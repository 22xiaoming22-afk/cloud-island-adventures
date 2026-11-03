import 'server-only';
import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import {CLOUD_SAVE_MAX_BYTES} from './constants';
export class CloudRequestError extends Error { constructor(readonly status:number){super('Cloud request rejected');} }
export async function readCloudRequest(request:Request,maxBytes=CLOUD_SAVE_MAX_BYTES+2048){
 const config=parentConfig(process.env);
 if(!config.configured||request.headers.get('origin')!==new URL(config.siteUrl).origin)throw new CloudRequestError(403);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw new CloudRequestError(415);
 const limit=maxBytes,length=request.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw new CloudRequestError(413);
 const reader=request.body?.getReader();if(!reader)throw new CloudRequestError(400);
 const parts:Uint8Array[]=[];let size=0;
 try{while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>limit){await reader.cancel();throw new CloudRequestError(413);}parts.push(chunk.value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
 try{const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!value||typeof value!=='object'||Array.isArray(value))throw Error();return value as Record<string,unknown>;}catch{throw new CloudRequestError(400);}
}
