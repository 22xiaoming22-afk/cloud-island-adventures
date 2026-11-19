export type StoryWord={zh:string;en:string;image:string};
export type StoryBeat={word:string;text:string;gap:string;zh:string;prompt?:string};
export type StoryQuestion={id:string;stage:number;beat:StoryBeat;choices:{id:string;word:string}[];answer:string;listeningSentence?:{text:string;zh:string}};
export type StoryLevel={level:number;catalogLevel:number;title:string;zh:string;intro:string;opening:string;beats:StoryBeat[];questions:StoryQuestion[];image:string};
export const storyWords:Record<string,StoryWord>;
export const storyStages:readonly (readonly [string,string])[];
export const storyLevels:readonly StoryLevel[];
export function storyQuestionMode(catalogLevel:number,stage:number):number;
export function storyCheckpointAfter(catalogLevel:number,answered:number):boolean;
