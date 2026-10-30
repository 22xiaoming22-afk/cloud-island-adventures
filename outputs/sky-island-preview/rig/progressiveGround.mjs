// Two complete buffers plus one small scratch canvas. Partial terrain is never
// published. Camera motion keeps using overscan while replacement work yields.
export function createProgressiveGround({createCanvas,paint,schedule=fn=>setTimeout(fn,0),now=()=>performance.now(),pad=320,patchWidth=384,patchHeight=192,budgetMs=4}){
 let front=null,back=null,scratch=null,job=null,serial=0,maxSlice=0;
 function begin(view){
  const token=++serial,layer=back||createCanvas();back=null;
  layer.width=Math.ceil(view.width+pad*2);layer.height=Math.ceil(view.height+pad*2);
  scratch??=createCanvas();
  const current={token,view:{...view},layer,x:0,y:0};job=current;
  function batch(){
   if(job!==current||token!==serial)return;
   const started=now();
   do{
    const w=Math.min(patchWidth,layer.width-current.x),h=Math.min(patchHeight,layer.height-current.y);
    scratch.width=w;scratch.height=h;
    paint(scratch,{...current.view,width:w,height:h,x:current.view.x+pad-current.x,y:current.view.y+pad-current.y});
    layer.getContext('2d').drawImage(scratch,current.x,current.y);
    current.x+=patchWidth;if(current.x>=layer.width){current.x=0;current.y+=patchHeight;}
   }while(current.y<layer.height&&now()-started<budgetMs);
   maxSlice=Math.max(maxSlice,now()-started);
   if(current.y>=layer.height){back=front?.layer||null;front={...current.view,layer};job=null;}
   else schedule(batch);
  }
  schedule(batch);
 }
 return {
  draw(ctx,view){
   if(job&&(job.view.key!==view.key||job.view.owner!==view.owner)){back=job.layer;job=null;++serial;}
   const valid=front&&front.key===view.key&&front.owner===view.owner;
   if(!job&&(!valid||Math.abs(view.x-front.x)>96||Math.abs(view.y-front.y)>96))begin(view);
   if(valid)ctx.drawImage(front.layer,view.x-front.x-pad,view.y-front.y-pad);
   return !!valid;
  },
  ready(view){return !!front&&front.key===view.key&&front.owner===view.owner;},
  stats(){return {building:!!job,maxSliceMs:maxSlice,buffers:(front?1:0)+(back?1:0)+(job?1:0),patchWidth,patchHeight};}
 };
}
