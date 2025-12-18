import { _decorator, Component, AudioClip, AudioSource, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('sfx_manager')
export class sfx_manager extends Component {

    @property({ type: [AudioClip] })
    public sfx_clips: AudioClip[] = [];

    private audio_source: AudioSource | null = null;

    start() {
        this.audio_source = this.getComponent(AudioSource);
        if (!this.audio_source) {
            //console.error("No AudioSource component found on sfx_manager node.");
        }
    }

    play_by_name(name: string) {
        if (!this.audio_source) return;
        const clip = this.sfx_clips.find(clip => clip.name === name);
        if (!clip) {
            //console.error(`SFX clip named "${name}" not found.`);
            return;
        }
        this.audio_source.clip = clip;
        this.audio_source.play();
    }

    play_by_name_one_shot(name: string) {
        const clip = this.sfx_clips.find(clip => clip.name === name);
        if (!clip) {
            //console.error(`SFX clip named "${name}" not found.`);
            return;
        }

        const tempNode = new Node(`TempAudioSource_${name}`);
        this.node.addChild(tempNode);

        const tempSource = tempNode.addComponent(AudioSource);
        tempSource.clip = clip;
        tempSource.play();

        const duration = clip.getDuration();
        setTimeout(() => {
            tempNode.destroy();
        }, duration * 1000);
    }
}
