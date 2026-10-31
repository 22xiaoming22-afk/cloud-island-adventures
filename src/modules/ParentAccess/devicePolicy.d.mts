export const DEVICE_OWNER_KEY: 'cloud-island-parent-device-owner-v1';
export function isParentUserId(value:unknown):value is string;
export type DeviceStatus='allowed'|'claim-required'|'different-owner'|'storage-unavailable'|'invalid-user';
export interface DeviceStorage {readonly length:number;key(index:number):string|null;getItem(key:string):string|null;setItem(key:string,value:string):void;}
export function isLocalProgressKey(key:unknown):boolean;
export function checkDeviceAccount(storage:DeviceStorage,userId:string):{status:DeviceStatus};
export function claimDeviceAccount(storage:DeviceStorage,userId:string):{status:DeviceStatus};
