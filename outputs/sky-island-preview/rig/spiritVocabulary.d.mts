type SpiritRow={word:string;group:1|2|3;zh?:string;image?:string};
export const spiritVocabulary:Readonly<Record<string,SpiritRow>>;
export const spiritReviewWords:Readonly<Record<string,{zh:string;image:string;audio?:string}>>;
export function spiritWordCue(name:string):(SpiritRow&{audio:string})|null;
export function trailPreviewKey(scope:string):string;
export function onlineVocabularyScope(storage:Pick<Storage,'getItem'>):string;
export function recordSpiritExposure(scope:string,word:string,storage:Pick<Storage,'getItem'|'setItem'>):void;
type Storage=Pick<globalThis.Storage,'getItem'|'setItem'>;
export function createSpiritEncounter(options:{scope:()=>string;storage:()=>Storage;allowed:()=>boolean;makeAudio?:(url:string)=>{ended:boolean;pause():void;play():Promise<void>};now?:()=>number}):{meet(name:string,options?:{replay?:boolean}):boolean;stop():void};
