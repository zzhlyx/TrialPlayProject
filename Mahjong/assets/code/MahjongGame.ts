import { _decorator, Component,Node, Button, Sprite, SpriteFrame, tween, Vec3, Label, UITransform } from 'cc';
const { ccclass, property } = _decorator;
import { sfx_manager } from './sfx_manager';


// 定义全局函数（在window上暴露）
(window as any).gameStart = function() {
    
    
};

// 定义全局函数（在window上暴露）
(window as any).gameClose = function() {
    
};

@ccclass('MahjongGame')
export class MahjongGame extends Component {

    @property(sfx_manager)
    sfx_manager_instance: sfx_manager

    @property(Node)
    hand: Node

    @property(Node)
    mahjongRoot: Node = null!;        // 4x6麻将容器（24个子节点）

    @property([SpriteFrame])
    mahjongIcons: SpriteFrame[] = []; // 34种麻将图案

    @property(SpriteFrame)
    mahjongBg: SpriteFrame = null!;   // 麻将背景图

    @property(Node)
    bottomSlots: Node = null!;        // 底部4格子容器

    @property(Label)
    hintLabel: Label = null!;         // 顶部提示

    @property(Node)
    download_page: Node;

    @property(Node)
    BigBg: Node;

    @property(Node)
    Root: Node;

    private bottomItems: Node[] = [];
    private isFly : boolean = false;

    start() {

        this.Root.scale =new Vec3(0.9,0.9,0.9);

        this.initMahjongGrid();
        this.loopHint();
        this.start_breathing_animation(this.hand)
        // Mintegral 游戏准备
        window.gameReady && window.gameReady();

    }

    // 初始化麻将格子
    initMahjongGrid() {
        const tiles = this.mahjongRoot.children;

        // 1. 随机选择 8 种麻将
        const selectedTypes: number[] = [];
        const totalTypes = this.mahjongIcons.length;
        while (selectedTypes.length < 4) {
            const idx = Math.floor(Math.random() * totalTypes);
            if (!selectedTypes.includes(idx)) selectedTypes.push(idx);
        }

        // 2. 每种麻将放3张 => 12张
        let typeList: number[] = [];
        for (let t of selectedTypes) {
            for (let r = 0; r < 3; r++) typeList.push(t);
        }

        // 3. 打乱顺序
        typeList.sort(() => Math.random() - 0.5);

        // 4. 设置 tile
        for (let i = 0; i < tiles.length; i++) {
            const tile = tiles[i];
            const bg = tile.getChildByName('Bg')?.getComponent(Sprite);
            const icon = tile.getChildByName('Icon')?.getComponent(Sprite);

            if (bg) bg.spriteFrame = this.mahjongBg;

            const typeId = typeList[i];
            tile['mahjongType'] = typeId;
            if (icon) icon.spriteFrame = this.mahjongIcons[typeId];

            const btn = tile.getComponent(Button) || tile.addComponent(Button);
            btn.node.on(Button.EventType.CLICK, () => this.onClickMahjong(tile), this);
        }
    }

    // 点击麻将
    onClickMahjong(tile: Node) {
        if (this.bottomItems.length >= this.bottomSlots.children.length || this.isFly) return; // Slot已满
        this.isFly =true;
        const clone = tile;
        clone.setParent(this.node,true);
        clone['mahjongType'] = tile['mahjongType']; // 继承类型
        this.hand.active = false
        const slotNode = this.bottomSlots.children[this.bottomItems.length];
        this.sfx_manager_instance.play_by_name("ClickTile");
        // 获取 Slot 的大小
        const slotTrans = slotNode.getComponent(UITransform);
        const cloneTrans = clone.getComponent(UITransform);
        let targetScale = new Vec3(1, 1, 1);
        if (slotTrans && cloneTrans) {
            targetScale = new Vec3(
                slotTrans.width / cloneTrans.width,
                slotTrans.height / cloneTrans.height,
                1
            );
        }

        tween(clone)
            .to(0.2, { worldPosition: slotNode.worldPosition, scale: targetScale })
            .call(() => {
                this.bottomItems.push(clone);
                this.checkEliminateSlot(); // Slot消除逻辑
                this.checkWinOrLose();    // 胜利/失败检查
                this.isFly =false;
            })
            .start();

    }

    // 检查底部 Slot 是否有 >=3个相同麻将并消除
    checkEliminateSlot() {
        const typeMap: Record<number, Node[]> = {};
        for (const item of this.bottomItems) {
            if (!item) continue;
            const type = item['mahjongType'];
            if (!typeMap[type]) typeMap[type] = [];
            typeMap[type].push(item);
        }

        for (const key in typeMap) {
            if (typeMap[key].length >= 3) {
                const group = typeMap[key].slice(0, 3);
                this.playEliminateAnim(group);
                this.bottomItems = this.bottomItems.filter(i => !group.includes(i));
                this.reorderBottomItems();
                break; // 每次只消除一组
            }
        }
    }

    // Slot 内麻将重新排列
    reorderBottomItems() {
        this.bottomItems.forEach((item, index) => {
            const slotNode = this.bottomSlots.children[index];
            tween(item)
                .to(0.2, { worldPosition: slotNode.worldPosition})
                .start();
        });
    }

    // 消除动画
    playEliminateAnim(group: Node[]) {
        group.forEach(item => {
            tween(item)
                .to(0.15, { scale: new Vec3(1.3, 1.3, 1) }).call(()=>{
                    this.sfx_manager_instance.play_by_name("Boom");
                })
                .to(0.15, { scale: new Vec3(0, 0, 0) })
                .call(() => item.destroy())
                .start();
        });
    }

    // 检查胜利/失败
    checkWinOrLose() {
        // 胜利条件
        const allMahjongCleared = this.mahjongRoot.children.every(tile => !tile.active) && this.bottomItems.length === 0;
        if (allMahjongCleared) {
             setTimeout(() => {
                    this.showResult();
                }, 500); 
            return;
        }

        // 失败条件
        if (this.bottomItems.length === this.bottomSlots.children.length) {
            const typeMap: Record<number, Node[]> = {};
            for (const item of this.bottomItems) {
                const type = item['mahjongType'];
                if (!typeMap[type]) typeMap[type] = [];
                typeMap[type].push(item);
            }
            const canEliminate = Object.values(typeMap).some(arr => arr.length >= 3);
            if (!canEliminate) {
                 setTimeout(() => {
                    this.showResult();
                }, 500); 
            }
        }
    }

    // 显示结果
    showResult() {
        window.gameEnd && window.gameEnd();
        this.download_page.active = true;
        this.BigBg.active = true;
        this.Root.active=false;
         for (const item of this.bottomItems)
        {
            item.destroy();
        }
        this.sfx_manager_instance.play_by_name("showPanel");
    }

    // 顶部提示动画
    loopHint() {
        if (!this.hintLabel) return;
        tween(this.hintLabel.node)
            .repeatForever(
                tween()
                    .to(0.6, { scale: new Vec3(1.15, 1.15, 1) })
                    .to(0.6, { scale: new Vec3(1, 1, 1) })
            )
            .start();
    }

    start_breathing_animation(target: Node) {
        const t = tween(target)
            .repeatForever(
                tween()
                    .to(0.5, { scale: new Vec3(1.2, 1.2, 1.2) }, { easing: 'sineInOut' })
                    .to(0.5, { scale: new Vec3(1.0, 1.0, 1.0) }, { easing: 'sineInOut' })
            )
            .start();
    }

}
