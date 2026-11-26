export type ActivityArea='lobby'|'story'|'room'|'island'|'cave'|'speaking';
export function islandActivityArea(state:{ready:boolean;preview:boolean;returning:boolean;cave:boolean;caveReady?:boolean}):'island'|'cave'|null;
export function createActivityReporter(win:Window,getArea:()=>ActivityArea|null,options?:{enabled?:boolean}):{destroy():void};
