export type ProgressSnapshot={initialized:boolean;revision:number;state:Record<string,unknown>|null;savedAt:string|null};
export type ProgressReply={ok?:boolean;replayed?:boolean;initialized?:boolean;revision:number;state:Record<string,unknown>;savedAt:string;result?:Record<string,unknown>};
export type ProgressClient={load():Promise<ProgressReply>;submit(command:Record<string,unknown>):Promise<ProgressReply>;snapshot():ProgressSnapshot|null;close():void};
export class ProgressError extends Error {code:string;constructor(code:string);}
export function browserProgressClient(options:{accountId:string;slot:number;guard:()=>void;onState?:(snapshot:ProgressSnapshot)=>void;storage?:Storage;locks?:LockManager;request?:typeof fetch;uuid?:()=>string}):ProgressClient;
