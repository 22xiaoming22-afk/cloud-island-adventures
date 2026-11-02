export const turns:ReadonlyArray<{prompt:string;goal:string;hint:string;clip:string}>;
export const maxBytes:number;
export function limitedBody(req:Request,limit:number):Promise<Buffer>;
export function audible(bytes:Buffer):boolean;
