export type PracticeMode='phrases'|'speaking';
export function practiceMode(allowed:boolean,win?:Window,accountId?:string):PracticeMode;
export function selectPracticeMode(mode:PracticeMode,allowed:boolean,win?:Window,accountId?:string):boolean;
export function subscribePracticeMode(listener:()=>void):()=>void;
