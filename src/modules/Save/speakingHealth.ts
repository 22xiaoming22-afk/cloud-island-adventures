// Neutral, local-only progression. No story catalogue, transcript or API access.
export const BASE_HERO_HP=5;
export const MAX_SPEAKING_HEALTH_BONUS=5;
export const SPEAKING_HEALTH_POINTS_PER_HEART=120;
export const MAX_SPEAKING_HEALTH_POINTS=600;
const MAX_CREDITS=50;
export type SpeakingHealthCredit={level:number;at:string};
export type SpeakingHealthProgress={version:1;credits:Record<string,SpeakingHealthCredit>};
export type SpeakingHealthSummary={version:1;points:number};
export type SpeakingHealthState={hp?:number;speakingHealth?:unknown;backpack?:unknown};
const record=(value:unknown):Record<string,unknown>|null=>!!value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const validLevel=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=10;
const validKey=(value:unknown):value is string=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,159}$/.test(value);
function validTime(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return false;
 const parsed=Date.parse(value);return Number.isFinite(parsed)&&new Date(parsed).toISOString()===value;
}
export function speakingHealthPointsForLevel(level:unknown){
 if(!validLevel(level))return 0;
 return level<=3?12:level<=6?15:level<=8?20:24;
}
export function normalizeSpeakingHealthProgress(raw:unknown):SpeakingHealthProgress{
 const source=record(raw),credits=source?.version===1?record(source.credits):null;
 if(!credits)return {version:1,credits:{}};
 const entries=Object.entries(credits).flatMap(([key,value]):Array<[string,SpeakingHealthCredit]>=>{
  const row=record(value);return validKey(key)&&row&&validLevel(row.level)&&validTime(row.at)?[[key,{level:row.level,at:row.at}]]:[];
 }).sort((a,b)=>a[1].at.localeCompare(b[1].at)||a[0].localeCompare(b[0])).slice(0,MAX_CREDITS);
 return {version:1,credits:Object.fromEntries(entries)};
}
export function normalizeSpeakingHealthSummary(raw:unknown):SpeakingHealthSummary{
 const value=record(raw),points=value?.points;
 return {version:1,points:value?.version===1&&typeof points==='number'&&Number.isSafeInteger(points)&&points>=0&&points<=MAX_SPEAKING_HEALTH_POINTS?points:0};
}
export function speakingHealthSummary(raw:unknown):SpeakingHealthSummary{
 const progress=normalizeSpeakingHealthProgress(raw);
 return {version:1,points:Math.min(MAX_SPEAKING_HEALTH_POINTS,Object.values(progress.credits).reduce((sum,row)=>sum+speakingHealthPointsForLevel(row.level),0))};
}
export function speakingHealthBonus(raw:unknown){return Math.floor(normalizeSpeakingHealthSummary(raw).points/SPEAKING_HEALTH_POINTS_PER_HEART);}
export function maxHeroHp(state:SpeakingHealthState){return BASE_HERO_HP+speakingHealthBonus(state.speakingHealth);}
export function applyHeroHealthSummary(state:SpeakingHealthState,backpack:unknown){
 const owner=record(state.backpack)?.slot,incomingOwner=record(backpack)?.slot;
 if(owner!==undefined&&owner!==null&&String(owner)!==String(incomingOwner))return false;
 const current=normalizeSpeakingHealthSummary(state.speakingHealth),incoming=normalizeSpeakingHealthSummary(record(backpack)?.speakingHealth);
 if(incoming.points<=current.points)return false;
 const before=BASE_HERO_HP+speakingHealthBonus(current);
 state.speakingHealth=incoming;
 const maximum=maxHeroHp(state),delta=maximum-before;
 // Only a newly earned max-HP increment grants its new filled segment. A
 // replay/stale packet cannot heal; increasing the cap never revives a defeat.
 if(delta>0&&typeof state.hp==='number'&&Number.isFinite(state.hp)&&state.hp>0)state.hp=Math.min(maximum,state.hp+delta);
 return true;
}
export function speakingHealthStatus(raw:unknown,level:unknown){
 const summary=normalizeSpeakingHealthSummary(raw),bonus=speakingHealthBonus(summary),maxed=bonus>=MAX_SPEAKING_HEALTH_BONUS,unit=speakingHealthPointsForLevel(level)||12;
 return {bonus,remainingAnswers:maxed?0:Math.ceil((SPEAKING_HEALTH_POINTS_PER_HEART-summary.points%SPEAKING_HEALTH_POINTS_PER_HEART)/unit),maxed,points:summary.points,maxHp:BASE_HERO_HP+bonus};
}
export function recordSpeakingHealthAnswer(raw:unknown,input:{questionId?:unknown;level?:unknown;correct:boolean;spoken:boolean},at=new Date().toISOString()):SpeakingHealthProgress{
 const progress=normalizeSpeakingHealthProgress(raw);
 if(input.correct!==true||input.spoken!==true||!validKey(input.questionId)||!validLevel(input.level)||!validTime(at)||Object.hasOwn(progress.credits,input.questionId)||speakingHealthSummary(progress).points>=MAX_SPEAKING_HEALTH_POINTS)return progress;
 return normalizeSpeakingHealthProgress({version:1,credits:{...progress.credits,[input.questionId]:{level:input.level,at}}});
}
/** Existing persisted IDs win collisions: a stale retry or changed difficulty
 * never reweights a previously earned answer. Novel IDs are merged monotonically. */
export function mergeSpeakingHealthProgress(incoming:unknown,persisted:unknown):SpeakingHealthProgress{
 const first=normalizeSpeakingHealthProgress(incoming),latest=normalizeSpeakingHealthProgress(persisted);
 return normalizeSpeakingHealthProgress({version:1,credits:{...first.credits,...latest.credits}});
}
export function mergeSpeakingHealthSave<T extends {cultivation:{speakingHealth?:SpeakingHealthProgress}}>(save:T,latest?:T|null):T{
 // The on-disk legacy snapshot can precede the cultivation section entirely.
 return {...save,cultivation:{...save.cultivation,speakingHealth:mergeSpeakingHealthProgress(save.cultivation.speakingHealth,latest?.cultivation?.speakingHealth)}};
}
