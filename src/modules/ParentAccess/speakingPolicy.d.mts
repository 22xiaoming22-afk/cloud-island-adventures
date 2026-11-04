export function speakingUserAllowed(userId:unknown,raw:unknown):boolean;
export function readSpeakingAccess(fetcher?:typeof fetch,options?:{signal?:AbortSignal;timeoutMs?:number}):Promise<boolean>;
export function createSpeakingAccessLifecycle(options?:{fetcher?:typeof fetch;window?:Window;document?:Document;onPending?:()=>void;onAllowed?:(allowed:boolean)=>void;timeoutMs?:number;channelFactory?:(name:string)=>BroadcastChannel|null}):{verify:()=>Promise<void>;suspend:()=>void;destroy:()=>void};
