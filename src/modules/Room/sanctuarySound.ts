// Quiet original pentatonic tones, synthesized locally after an explicit tap.
export class SanctuarySound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private muted = true;
  private step = 0;
  private away = !document.hasFocus();
  private get paused() { return this.muted || this.away || document.hidden || document.documentElement.dataset.parentSessionPaused === 'true'; }
  private readonly sync = () => {
    if (this.paused) void this.context?.suspend().catch(() => {});
    else void this.context?.resume().then(() => { if (this.paused) void this.context?.suspend().catch(() => {}); }).catch(() => {});
  };
  private readonly blur = () => { this.away = true; this.sync(); };
  private readonly focus = () => { this.away = false; this.sync(); };
  private readonly visibility = () => { this.away = document.hidden || !document.hasFocus(); this.sync(); };
  constructor() { document.addEventListener("visibilitychange", this.visibility); document.addEventListener('parent-session-state', this.sync); window.addEventListener('blur', this.blur); window.addEventListener('focus', this.focus); }
  setMuted(value: boolean) {
    this.muted = value;
    if (!value && !this.context) {
      this.context = new AudioContext(); this.master = this.context.createGain(); this.master.gain.value = .10; this.master.connect(this.context.destination);
      this.timer = setInterval(() => this.ambient(), 2300);
    }
    this.sync();
  }
  private note(frequency: number, duration: number, volume: number, delay = 0) {
    if (!this.context || !this.master || this.paused || this.context.state !== 'running') return;
    const time = this.context.currentTime + delay;
    const osc = this.context.createOscillator(), gain = this.context.createGain();
    osc.type = "sine"; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, time); gain.gain.exponentialRampToValueAtTime(volume, time + .03); gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    osc.connect(gain); gain.connect(this.master); osc.start(time); osc.stop(time + duration + .05);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }
  private ambient() {
    if (this.paused || this.context?.state !== 'running') return;
    const scale = [261.63, 293.66, 329.63, 392, 440, 392, 329.63, 293.66];
    const note = scale[this.step++ % scale.length]; this.note(note / 2, 3.8, .10); this.note(note, 2.7, .14); this.note(note * 2, 1.8, .025, .12);
  }
  chime(type: "tap" | "wear" | "buy") {
    this.note(type === "tap" ? 523.25 : 659.25, .4, .13);
    if (type !== "tap") this.note(type === "buy" ? 880 : 783.99, .8, .12, .12);
  }
  dispose() { this.muted = true; if (this.timer) clearInterval(this.timer); document.removeEventListener("visibilitychange", this.visibility); document.removeEventListener('parent-session-state', this.sync); window.removeEventListener('blur', this.blur); window.removeEventListener('focus', this.focus); void this.context?.close(); }
}
