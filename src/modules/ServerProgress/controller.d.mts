import type {ProgressClient,ProgressSnapshot,ProgressReply} from './client.mjs';
export type OnlineStatus={status:'loading'|'saving'|'ready'|'error'|'session';code:string;snapshot:ProgressSnapshot|null;readEpoch:number};
export type OnlineController={refresh():Promise<ProgressReply>;submit(command:Record<string,unknown>):Promise<ProgressReply>;destroy():void};
export function createOnlineController(options:{makeClient:(callbacks:{guard:()=>void;onState:(snapshot:ProgressSnapshot)=>void})=>ProgressClient;watchSession:(notify:(status:string)=>void)=>{destroy():void};guard:()=>void;onState:(state:OnlineStatus)=>void}):OnlineController;
