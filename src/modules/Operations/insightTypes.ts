export type InsightReport={
 dayFrom:string;dayTo:string;
 trail:{level:number;started:number;completed:number;retried:number}[];
 journey:{lobby:number;island:number;task:number};
 coins:{granted:number;spent:number;unlocked:number;completed:number};
 health:{scene:string;device:string;kind:string;affected:number}[];
 top:{kind:string;subject:string;affected:number}[];
};
