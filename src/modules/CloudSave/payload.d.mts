export type CloudBundle={format:'skysprig-cloud-slot';version:1;slot:number;capturedAt:string;main:{format:'local-adventure-slot';version:1;slot:number;savedAt:string;save:Record<string,unknown>};island:Record<string,unknown>|null};
export const MAX_BYTES:number;
export function validSlot(value:unknown):boolean;
export function mainBackup(raw:unknown,slot:number):CloudBundle['main'];
export function islandBackup(raw:unknown,slot:number):CloudBundle['island'];
export function cloudBundle(main:unknown,island:unknown,slot:number,now?:Date):CloudBundle;
export function validateCloudBundle(raw:unknown):CloudBundle;
