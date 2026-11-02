import {mergePhraseProgress,type PhraseProgress} from '@/modules/PhraseAdventure/content.mjs';

/** Separate, monotonic local practice progress; never changes speaking credit. */
export function mergePhraseProgressSave<T extends {phraseAdventure?:unknown}>(save:T,previous?:{phraseAdventure?:unknown}|null):T&{phraseAdventure:PhraseProgress}{
 return {...save,phraseAdventure:mergePhraseProgress(save.phraseAdventure,previous?.phraseAdventure)};
}
