export type PracticeMode='phrases'|'speaking';
export function practiceMode(allowed:boolean,win?:Window):PracticeMode;
export function selectPracticeMode(mode:PracticeMode,allowed:boolean,win?:Window):boolean;
export function subscribePracticeMode(listener:()=>void):()=>void;
