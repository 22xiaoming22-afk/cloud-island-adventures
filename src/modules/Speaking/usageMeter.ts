// Local operational counters only: never store prompts, transcripts, audio or learner IDs.
export const REALTIME_MODEL = 'gpt-realtime-2.1-mini';
export const USAGE_KEY = 'voice-usage-v1';
export const USAGE_EVENT = 'voice-usage-changed';
export type UsageRow = { day: string; model: string; responses: number; evaluations: number; incomplete: number; textInput: number; audioInput: number; textCached: number; audioCached: number; textOutput: number; audioOutput: number; estimatedUSD: number | null };
type Ledger = { version: 1; startedAt: string; rows: UsageRow[]; seen: string[] };
type Usage = { input_token_details?: { text_tokens?: number; audio_tokens?: number; image_tokens?: number; cached_tokens?: number; cached_tokens_details?: { text_tokens?: number; audio_tokens?: number } }; output_tokens?: number; output_token_details?: { text_tokens?: number; audio_tokens?: number } };
export type MeterEvent = { type?: string; session?: { model?: string }; response?: { id?: string; status?: string; usage?: Usage; metadata?: { request_id?: string }; output?: { type?: string; name?: string }[] } };
const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0;
export function emptyUsage(): Ledger { return { version: 1, startedAt: new Date().toISOString(), rows: [], seen: [] }; }
export function readUsage(): Ledger {
  try { const value = JSON.parse(localStorage.getItem(USAGE_KEY) || 'null'); if (value?.version === 1 && Array.isArray(value.rows) && Array.isArray(value.seen)) return value; } catch { /* unavailable storage must not stop play */ }
  return emptyUsage();
}
export function addUsage(ledger: Ledger, event: MeterEvent, model: string, now = new Date()): Ledger {
  const response = event.response, usage = response?.usage;
  if (event.type !== 'response.done' || !response?.id || ledger.seen.includes(response.id)) return ledger;
  const input = usage?.input_token_details, output = usage?.output_token_details, cached = input?.cached_tokens_details;
  const ti = count(input?.text_tokens), ai = count(input?.audio_tokens), tc = Math.min(ti, count(cached?.text_tokens)), ac = Math.min(ai, count(cached?.audio_tokens));
  const to = count(output?.text_tokens), ao = count(output?.audio_tokens);
  // Output text_tokens includes reasoning tokens; never add reasoning_tokens a second time.
  const priced = model === REALTIME_MODEL && !!input && !!output && !count(input.image_tokens) && count(usage?.output_tokens) === to + ao && count(input.cached_tokens) === tc + ac;
  const cost = priced ? ((ti - tc) * .60 + tc * .06 + (ai - ac) * 10 + ac * .30 + to * 2.40 + ao * 20) / 1e6 : null;
  const day = now.toISOString().slice(0, 10), rows = ledger.rows.map(row => ({ ...row }));
  let row = rows.find(item => item.day === day && item.model === model);
  if (!row) { row = { day, model, responses: 0, evaluations: 0, incomplete: 0, textInput: 0, audioInput: 0, textCached: 0, audioCached: 0, textOutput: 0, audioOutput: 0, estimatedUSD: 0 }; rows.push(row); }
  row.responses++; row.evaluations += Number(response.metadata?.request_id?.startsWith('evaluation-') || response.output?.some(item => item.type === 'function_call' && item.name === 'report_answer') || false);
  row.incomplete += Number(response.status !== 'completed'); row.textInput += ti; row.audioInput += ai; row.textCached += tc; row.audioCached += ac; row.textOutput += to; row.audioOutput += ao;
  row.estimatedUSD = row.estimatedUSD === null || cost === null ? null : row.estimatedUSD + cost;
  return { ...ledger, rows, seen: [...ledger.seen.slice(-9999), response.id] };
}
export function createUsageRecorder() {
  let model = REALTIME_MODEL;
  return (event: MeterEvent) => {
    if (event.session?.model) model = event.session.model;
    if (event.type !== 'response.done') return;
    try { const before = readUsage(), after = addUsage(before, event, model); if (before === after) return; localStorage.setItem(USAGE_KEY, JSON.stringify(after)); window.dispatchEvent(new Event(USAGE_EVENT)); } catch { /* quota/private mode: no gameplay failure */ }
  };
}
