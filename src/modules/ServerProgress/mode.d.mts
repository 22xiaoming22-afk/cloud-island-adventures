export function readProgressMode(accountId:string,request?:typeof fetch,signal?:AbortSignal):Promise<'online'|'legacy'|'preserved'|'world'>;
