export type WorldResult={error?:string;ok?:boolean;revision?:number;replayed?:boolean;snapshot?:Record<string,unknown>};
export type WorldIO={load:()=>Promise<{error?:string;revision?:number;snapshot?:Record<string,unknown>|null}>;commit:(id:string,base:number,room:number,cmd:object,snapshot:unknown)=>Promise<WorldResult>};
export function visibleWorldSnapshot(snapshot:Record<string,unknown>):Record<string,unknown>;
export function executeWorld(io:WorldIO,request:{requestId:string;revision:number;command:object},options?:{delta?:boolean}):Promise<WorldResult>;
