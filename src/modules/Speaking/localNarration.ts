// Device narration is playback only: no microphone, transport, or API session.
let activeStop: (() => void) | null = null;

export function deviceSpeechTimeout(words: string): number {
  const count = words.trim() ? words.trim().split(/\s+/).length : 0;
  return Math.min(90_000, Math.max(10_000, count * 1600 + 7000));
}

/** Read the complete current text with the device voice, never a character voice. */
export function playDeviceSpeech(
  words: string,
  complete: () => void,
  failed: () => void,
  volume = 1,
): (() => void) | null {
  if (typeof window === 'undefined' || !window.speechSynthesis ||
      typeof SpeechSynthesisUtterance !== 'function' || !words.trim()) return null;
  const synthesis = window.speechSynthesis;
  if (typeof synthesis.speak !== 'function' || typeof synthesis.cancel !== 'function') return null;
  activeStop?.();
  let utterance: SpeechSynthesisUtterance;
  try { synthesis.cancel(); utterance = new SpeechSynthesisUtterance(words); } catch { return null; }
  utterance.lang = 'en-US';
  utterance.rate = .8;
  utterance.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const cleanup = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    utterance.onend = null;
    utterance.onerror = null;
    if (activeStop === stop) activeStop = null;
  };
  const stop = () => {
    if (finished) return;
    finished = true;
    const owned = activeStop === stop;
    cleanup();
    if (owned) { try { synthesis.cancel(); } catch { /* Already cancelled locally. */ } }
  };
  const finish = (error: boolean) => {
    if (finished) return;
    finished = true;
    const owned = activeStop === stop;
    cleanup();
    if (error && owned) { try { synthesis.cancel(); } catch { /* Still report playback failure. */ } }
    if (error) failed(); else complete();
  };
  utterance.onend = () => finish(false);
  utterance.onerror = () => finish(true);
  activeStop = stop;
  timer = setTimeout(() => finish(true), deviceSpeechTimeout(words));
  try {
    if (synthesis.paused) synthesis.resume();
    synthesis.speak(utterance);
  } catch {
    // Defer immediate platform failures until the caller can keep the stop handle.
    queueMicrotask(() => finish(true));
  }
  return stop;
}
