import { _decorator, director,Component, Node, tween, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Carousel')
export class Carousel extends Component {

    @property([Node])
    images: Node[] = [];   // 5 张图片节点（按顺序拖入）
    
    @property(Node)
    kuang: Node;   

    @property(Node)
    installButton: Node;  

    @property(Node)
    Root: Node;  

    private positions: Vec3[] = [];   // 三个可视位置（左、中、右）
    private scales: number[] = [0.8, 1.0, 0.8]; // 对应缩放
    private spacing = 500; // 左右图片的间距（可调）
    private centerX = 0;   // 中心位置
    private moveInterval = 3; // 每次切换的时间间隔
    private moveDuration = 0.8; // 动画时长
    private timer = 0;

    start() {
        if (this.images.length < 5) {
            
            return;
        }

        this.Root.setScale(new Vec3(0.7, 0.7, 0.7));
        tween(this.Root).to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' }).start();
        // 定义三个显示位置（左、中、右）
        this.positions = [
            new Vec3(this.centerX - this.spacing, 0, 0),
            new Vec3(this.centerX, 0, 0),
            new Vec3(this.centerX + this.spacing, 0, 0),
        ];

        // 初始化：显示前三张，其他隐藏到右侧排队
        for (let i = 0; i < this.images.length; i++) {
            const img = this.images[i];
            if (i < 3) {
                img.active = true;
                img.setPosition(this.positions[i]);
                img.setScale(new Vec3(this.scales[i], this.scales[i], 1));
            } else {
                // 隐藏排队的放到右侧等待
                img.active = true;
                img.setPosition(new Vec3(this.centerX + this.spacing * 2, 0, 0));
                img.setScale(new Vec3(0.8, 0.8, 1));
            }
        }

        this.schedule(this.moveNext.bind(this), this.moveInterval);
        this.start_breathing_animation(this.installButton);
    }

    moveNext() {
        // 让每个节点右移一个位置
        const left = this.images[0];
        const mid = this.images[1];
        const right = this.images[2];
        const next = this.images[3]; // 下一张要进来的
        const queue = this.images[4]; // 还在队列里的
        this.kuang.active =false;
        right.setSiblingIndex(5);
        // 动画移动：左 -> 出场；中 -> 左；右 -> 中；next -> 右
        tween(left)
            .to(this.moveDuration, { position: new Vec3(this.centerX - this.spacing * 2, 0, 0), scale: new Vec3(0.8, 0.8, 1) })
            .call(() => {
                // 移出视野后挪到队尾
                left.setPosition(new Vec3(this.centerX + this.spacing * 2, 0, 0));
            })
            .start();

        tween(mid)
            .to(this.moveDuration, { position: this.positions[0], scale: new Vec3(this.scales[0], this.scales[0], 1) })
            .start();

        tween(right)
            .to(this.moveDuration, { position: this.positions[1], scale: new Vec3(this.scales[1], this.scales[1], 1) })
            .call(()=>{
                this.kuang.active =true;
            })
            .start();

        tween(next)
            .to(this.moveDuration, { position: this.positions[2], scale: new Vec3(this.scales[2], this.scales[2], 1) })
            .start();

        // 更新数组顺序，让逻辑循环
        this.images.push(this.images.shift()!);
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

        // Mintegral 安装按钮示例
    on_clicked_Install_button() {
        window.install && window.install();
    }
     on_clicked_Restart_button() {
        director.loadScene("Mahjong");
    }
}
