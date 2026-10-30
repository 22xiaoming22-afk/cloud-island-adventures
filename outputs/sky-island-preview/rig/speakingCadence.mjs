// Session-only pacing for an optional authored friend request. This never
// evaluates speech, starts audio, records learning, or changes world progress.
export const SPEAKING_CADENCE = Object.freeze({ after: 480, defer: 180, quiet: 1.5, maxStep: .1 });

const sessionKey = value => typeof value === 'string' ? value.slice(0, 100) : '';
const pausedActivities = ['paused', 'building', 'creative', 'caveOpen', 'realmOpen', 'flying', 'modalOpen', 'homeOpen', 'speakingBusy', 'hidden'];

export function activeSpeakingExploration(context = {}) {
 if(context.sceneExploring===true)return !['paused','creative','hidden','speakingBusy','modalOpen'].some(key=>context[key]===true);
 return context.active === true && !pausedActivities.some(key => context[key] === true);
}

export function speakingSafeWindow(context = {}) {
 return context.active===true && !context.caveOpen && !context.realmOpen && !context.flying && activeSpeakingExploration(context) && context.safe === true
  && !context.enemyNearby && !context.bossActive && !context.taskActive && !context.combat;
}

export function createSpeakingCadence(key = '') {
 return { sessionKey: sessionKey(key), elapsed: 0, deferred: 0, quiet: 0, combatSeen: false, visible: false };
}

export function stepSpeakingCadence(previous, dt, context = {}) {
 const key = sessionKey(context.sessionKey), state = previous?.sessionKey === key ? { ...previous } : createSpeakingCadence(key);
 const active = activeSpeakingExploration(context), safe = speakingSafeWindow(context);
 const step = Number.isFinite(dt) && dt > 0 ? Math.min(dt, SPEAKING_CADENCE.maxStep) : 0;
 if (active) {
  state.elapsed = Math.min(SPEAKING_CADENCE.after, state.elapsed + step);
  state.deferred = Math.max(0, state.deferred - step);
  if (context.combat === true) state.combatSeen = true;
 }
 state.quiet = safe ? Math.min(SPEAKING_CADENCE.quiet, state.quiet + step) : 0;
 state.visible = safe && !context.combat && state.elapsed >= SPEAKING_CADENCE.after - 1e-6
  && state.deferred <= 1e-6 && state.quiet >= SPEAKING_CADENCE.quiet - 1e-6;
 return state;
}

// Choosing or closing an invitation is not a spoken answer. Leave the due
// moment intact, but give the child three active minutes before another offer.
export function deferSpeakingCadence(state) {
 return { ...state, deferred: SPEAKING_CADENCE.defer, quiet: 0, visible: false };
}

// Only the host's already-verified speaking receipt should call this.
export function completeSpeakingCadence(state) {
 return createSpeakingCadence(state.sessionKey);
}
