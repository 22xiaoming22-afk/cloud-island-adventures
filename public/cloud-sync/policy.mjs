// Shared by the room and island. No identifiers, tokens or progress in URLs.
export const SYNC_POLICY = 'game-progress-cloud-v1-20261101';
export const SYNC_INTERVAL_MS = 120_000;
export const DEVICE_OWNER_KEY = 'cloud-island-parent-device-owner-v1';
export const AUTH_CHANGE_KEY = 'cloud-island-parent-auth-change-v1';
export const syncPreferenceKey = id => `skysprig-cloud-auto-v1:${id}`;
export const mainKey = slot => `pokemon-adventure-save-v2-slot-${slot}`;
export const islandKey = slot => `cloudhaven.private-preview.world.v1.slot-${slot}`;
export const recordKey = (id, slot) => `skysprig-cloud-sync-v1:${id}:${slot}`;
export const journalKey = (id, slot) => `skysprig-cloud-journal-v1:${id}:${slot}`;
export const playLock = id => `skysprig-play-v1:${id}`;

// Timestamps are transport metadata, not progress. Clock skew cannot decide a winner.
export function progressValue(bundle) {
  if (!bundle) return null;
  const save = { ...bundle.main.save };
  delete save.updatedAt;
  const island = bundle.island ? { ...bundle.island } : null;
  if (island) delete island.savedAt;
  return { slot: bundle.slot, save, island };
}
export function stableJSON(value) {
  const sort = v => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v;
  return JSON.stringify(sort(value));
}
export async function fingerprint(bundle) {
  if (!bundle) return null;
  const bytes = new TextEncoder().encode(stableJSON(progressValue(bundle)));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
}

/** Three-way comparison. Never auto-merge inventories, health or rewards. */
export function decideSync({ local, remote, base, revision, empty = false }) {
  if (empty && revision > 0) return local === null ? 'adopt' : 'conflict';
  if (local === remote) return 'adopt';
  if (local === null) return remote === null ? 'adopt' : 'download';
  if (!base) return remote === null && revision === 0 ? 'upload' : 'conflict';
  if (revision < base.revision) return 'conflict';
  if (revision === base.revision) return remote === base.fingerprint ? 'upload' : 'conflict';
  return local === base.fingerprint ? 'download' : 'conflict';
}
