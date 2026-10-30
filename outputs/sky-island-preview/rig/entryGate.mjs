// Keep a restored night safe while artwork decodes and the first frames warm up.
export function createEntryGate(now=0){
 let stable=0,opened=false,readySince=null;
 return {step({time,frame,ready,hidden=false}){
  if(opened)return 'ready';
  if(!ready||hidden)readySince=null;
  else if(readySince===null)readySince=time;
  stable=ready&&!hidden&&frame>0&&frame<40?stable+1:0;
  // Slower devices must not get stuck behind a performance requirement after
  // every asset is ready. Give them a bounded warm-up, then allow play.
  if(stable>=6||(readySince!==null&&time-readySince>=2500&&frame>0&&frame<250)){opened=true;return 'ready';}
  return time-now>20000?'slow':'loading';
 },get ready(){return opened;}};
}
