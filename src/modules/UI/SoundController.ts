let musicContext: AudioContext | null = null;
let musicTimer: number | null = null;

export function playSound(kind: "appear" | "throw" | "shake" | "capture", enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const frequencies = { appear: 520, throw: 280, shake: 180, capture: 760 };
  oscillator.frequency.setValueAtTime(frequencies[kind], context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(kind === "capture" ? 1100 : 360, context.currentTime + 0.22);
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.28);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.3);
  oscillator.onended = () => void context.close();
}

export function setForestMusic(enabled: boolean) {
  if (typeof window === "undefined") return;
  if (!enabled) {
    if (musicTimer !== null) window.clearTimeout(musicTimer);
    musicTimer = null;
    void musicContext?.close();
    musicContext = null;
    return;
  }
  if (musicContext) return;
  musicContext = new AudioContext();
  void musicContext.resume();
  scheduleForestChimes(musicContext);
}

function scheduleForestChimes(context: AudioContext) {
  if (context !== musicContext || context.state === "closed") return;

  const notes = [523.25, 659.25, 783.99, 659.25, 587.33];
  const start = context.currentTime + 0.15;
  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + index * 0.62;
    const noteEnd = noteStart + 0.72;

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.018, noteStart + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteEnd);
  });

  musicTimer = window.setTimeout(() => scheduleForestChimes(context), 9000);
}
