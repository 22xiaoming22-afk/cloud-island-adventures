export type OpsReporter={
 capture(kind:string,subject:string,device?:string):void;
 issue(kind:string,area:string):void;
};
export const slowLoadMs:number;
export function validOpsMetric(kind:string,subject:string,device:string):boolean;
export function metricDevice(win:Window):'keyboard'|'small-touch'|'large-touch';
export function createOpsReporter(win:Window,enabled:boolean,request?:typeof fetch,accountStorage?:()=>Pick<Storage,'getItem'>):OpsReporter;
export function islandMetrics():OpsReporter;
export function islandConnectionLost(area:string):void;
