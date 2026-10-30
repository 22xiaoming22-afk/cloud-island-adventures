// Generated from src/modules/Speaking/fixedSpeech.ts by scripts/build-cloudhaven-speech.mjs.
let clips = [];
const banks = new Map();
const loading = new Map();
// Actual playback stays active between clips; concurrent sequences release independently.
const activeSequences = new Set();
export function isFixedSpeechActive() { return activeSequences.size > 0; }
export const normalizeSpeech = (text) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
export function loadFixedSpeech(source) {
    if (!source.startsWith('/assets/') || source.includes('..'))
        return Promise.resolve();
    const prefix = source.slice(0, source.lastIndexOf('/') + 1);
    const cached = banks.get(source);
    if (cached) {
        clips = cached;
        return Promise.resolve();
    }
    const pending = loading.get(source);
    if (pending)
        return pending;
    const request = fetch(source, { signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok)
        throw Error('Recording bank unavailable'); return r.json(); }).then(data => {
        const bank = Object.values(data?.entries || {}).filter((v) => !!v && typeof v === 'object' && 'url' in v && typeof v.url === 'string' && v.url.startsWith(prefix) && !v.url.includes('..') && 'text' in v && typeof v.text === 'string' && 'seconds' in v && typeof v.seconds === 'number' && Number.isFinite(v.seconds) && v.seconds > 0).sort((a, b) => normalizeSpeech(b.text).length - normalizeSpeech(a.text).length);
        banks.set(source, bank);
        clips = bank;
    }).catch(() => { clips = []; }).finally(() => { loading.delete(source); });
    loading.set(source, request);
    return request;
}
export function matchFixedSpeech(words, bank = clips) {
    let text = normalizeSpeech(words);
    const selected = [];
    while (text) {
        const clip = bank.find(c => { const key = normalizeSpeech(c.text); return key && (text === key || text.startsWith(key + ' ')); });
        if (!clip)
            return null;
        selected.push(clip);
        text = text.slice(normalizeSpeech(clip.text).length).trim();
        if (selected.length > 24)
            return null;
    }
    return selected.length ? selected : null;
}
export function playFixedSpeech(words, complete, failed, volume = 1, source, started) {
    const sequence = matchFixedSpeech(words, source ? banks.get(source) || [] : clips);
    if (!sequence)
        return null;
    const activity = Symbol();
    let cancelled = false, index = 0, timer = null;
    const audio = document.createElement('audio');
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.preload = 'auto';
    const clear = () => { if (timer !== null)
        clearTimeout(timer); timer = null; };
    let announced = false;
    audio.onplaying = () => { if (!cancelled && !announced) {
        announced = true;
        activeSequences.add(activity);
        started?.();
    } };
    const stop = () => { if (cancelled)
        return; cancelled = true; activeSequences.delete(activity); clear(); audio.onended = null; audio.onerror = null; audio.onplaying = null; audio.pause(); audio.removeAttribute('src'); };
    const error = () => { if (cancelled)
        return; stop(); failed(); };
    const next = () => { clear(); if (cancelled)
        return; const clip = sequence[index++]; if (!clip) {
        stop();
        complete();
        return;
    } try {
        audio.src = clip.url;
        if (cancelled)
            return;
        timer = setTimeout(error, Math.max(8000, clip.seconds * 1000 + 5000));
        void Promise.resolve(audio.play()).catch(error);
    }
    catch {
        error();
    } };
    audio.onended = next;
    audio.onerror = error;
    next();
    return stop;
}
