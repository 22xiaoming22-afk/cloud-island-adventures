export const CHECKPOINT_LIMITS=Object.freeze({seconds:300,kills:10});
export function newCheckpoint(key='',total=0){return{key,elapsed:0,kills:0,total:Number.isFinite(total)?total:0,pending:false};}
export function stepCheckpoint(old,dt,{key='',total=0,active=false,eligible=true}={}){
 const s=old?.key===key?{...old}:newCheckpoint(key,total),n=Number.isFinite(total)?Math.max(0,total):s.total;
 // Observe actual death transitions, not corpses or historical save totals.
 if(eligible)s.kills+=Math.max(0,n-s.total);s.total=n;
 if(active&&Number.isFinite(dt)&&dt>0)s.elapsed=Math.min(300,s.elapsed+Math.min(.1,dt));
 s.pending=s.kills>=10||s.elapsed>=300-1e-6;return s;
}
