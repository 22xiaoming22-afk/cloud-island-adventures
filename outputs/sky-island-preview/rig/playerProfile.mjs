// Generated from neutral Save/playerProfile.ts; run scripts/sync-player-profile.mjs.
export const PLAYER_NAME_LIMIT = 16;
export function playerName(value) { return typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/g, ' ') : ''; }
export function validPlayerName(value) { const name = playerName(value); return [...name].length > 0 && [...name].length <= PLAYER_NAME_LIMIT && /^[\p{L}\p{M}\p{N} .’'·-]+$/u.test(name) && /[\p{L}\p{N}]/u.test(name); }
/** Local display only: never interpolate this value into speech or API input. */
export function heroDisplayName(value) { return validPlayerName(value) ? playerName(value) : 'You'; }
export function normalizePlayerProfile(value) {
    if (!value || typeof value !== 'object')
        return null;
    const candidate = value;
    if (!validPlayerName(candidate.name) || (candidate.gender !== 'boy' && candidate.gender !== 'girl'))
        return null;
    return { version: 1, name: playerName(candidate.name), gender: candidate.gender };
}
