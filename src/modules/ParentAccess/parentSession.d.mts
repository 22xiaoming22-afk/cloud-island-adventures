export const PARENT_AUTH_CHANGE_KEY:'cloud-island-parent-auth-change-v1';
export const PARENT_AUTH_CHANNEL:'cloud-island-parent-auth-lifecycle-v1';
export type ParentSessionStatus='allowed'|'checking'|'suspended'|'auth-change'|'signed-out'|'inactive'|'replaced'|'different-user'|'unavailable';
export function readParentSession(fetcher?:typeof fetch,expectedUserId?:string,options?:{signal?:AbortSignal;timeoutMs?:number}):Promise<{status:ParentSessionStatus;userId?:string}>;
export function confirmParentSession(options?:{document?:Document;timeoutMs?:number}):Promise<void>;
export function createParentSessionLifecycle(options:{userId:string;fetcher?:typeof fetch;window?:Window;document?:Document;onState:(status:ParentSessionStatus,reason?:string)=>void;recoverGame?:boolean;serverAccount?:boolean;initiallyVerified?:boolean;timeoutMs?:number;channelFactory?:(name:string)=>BroadcastChannel|null}):{verify:()=>Promise<void>;suspend:()=>void;destroy:()=>void};
export function signalParentAuthChange(options?:{storage?:()=>Pick<Storage,'setItem'>;channelFactory?:(name:string)=>BroadcastChannel|null;nonce?:()=>string}):string;
