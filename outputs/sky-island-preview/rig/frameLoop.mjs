// One owner, one queued animation frame, even across rapid leave/re-enter.
export function createFrameLoop(step,request=requestAnimationFrame,cancel=cancelAnimationFrame){
 let ticket=null,generation=0,running=false;
 function stop(){running=false;generation++;if(ticket!==null)cancel(ticket);ticket=null;}
 function start(){stop();running=true;const visit=generation;
  const tick=time=>{ticket=null;if(!running||visit!==generation)return;step(time);if(running&&visit===generation)ticket=request(tick);};
  ticket=request(tick);
 }
 return{start,stop};
}
