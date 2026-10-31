export function islandProxyPort(env:Record<string,string|undefined>):number;
export function proxyIslandRequest(request:Request,parts:string[],env?:Record<string,string|undefined>,fetcher?:typeof fetch):Promise<Response>;
