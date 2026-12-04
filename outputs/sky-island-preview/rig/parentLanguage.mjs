// Generated from neutral UI/parentLanguage.ts; run scripts/sync-parent-language.mjs.
export const PARENT_LANGUAGE_KEY = 'adventure.parent-interface.language.v1';
export function isParentLanguage(value) { return value === 'zh-Hant' || value === 'en'; }
export function readParentLanguage(storage, search = '') {
    const requested = new URLSearchParams(search).get('parent-lang');
    if (isParentLanguage(requested))
        return requested;
    try {
        const saved = storage?.getItem(PARENT_LANGUAGE_KEY);
        if (isParentLanguage(saved))
            return saved;
    }
    catch { }
    return 'zh-Hant';
}
export function rememberParentLanguage(storage, value) {
    if (!isParentLanguage(value) || !storage)
        return false;
    try {
        storage.setItem(PARENT_LANGUAGE_KEY, value);
        return true;
    }
    catch {
        return false;
    }
}
export const ENGLISH_PARENT_LEVELS = [
    { label: 'Picture naming', detail: 'One concrete word, with a picture and a spoken example first.' },
    { label: 'Listen and choose', detail: 'Choose the useful answer from two options in the scene.' },
 {label:'Answer in a phrase',detail:'Listen to a short scene. Try two or three words. Getting the meaning across is enough.'},
    { label: 'A short phrase', detail: 'A short invitation, request, or offer to help.' },
    { label: 'Everyday phrases · with help', detail: 'Earlier Grade 1 scenes, with pictures and answer examples already available.' },
    { label: 'Everyday phrases · on their own', detail: 'The same everyday skills; try first and ask for a hint when needed.' },
    { label: 'Descriptions and steps · with help', detail: 'Earlier Grade 2 scenes: describe, compare, and explain simple steps.' },
    { label: 'Descriptions and steps · on their own', detail: 'Answer independently first, then ask for support when needed.' },
    { label: 'Clues and reasons · with help', detail: 'Earlier Grade 3 scenes: explain using the clues in the scene.' },
    { label: 'Clues and reasons · on their own', detail: 'Organize ideas independently; perfect grammar is not required.' },
    { label: 'A little plan', detail: 'Connect an action and its reason within the same scene.' },
];
