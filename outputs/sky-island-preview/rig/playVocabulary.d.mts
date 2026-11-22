export type PlayWord='wood'|'stone'|'chair'|'table'|'bed'|'lamp';
export type PlayVocabularyRow={heard:boolean;right:number;miss:number};
export const PLAY_WORDS:Readonly<Record<PlayWord,{zh:string;audio:string}>>;
export function readPlayVocabulary(slot:string,storage?:Pick<Storage,'getItem'>):Record<string,PlayVocabularyRow>;
export function notePlayWord(slot:string,word:string,outcome:'heard'|'right'|'miss',storage?:Pick<Storage,'getItem'|'setItem'>):void;
