const HIT_LIFE=.72, SHIELD_LIFE=.48, FLASH_LIFE=.16;
const damageRed='sepia(1) saturate(6) hue-rotate(315deg)';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Presentation only. Never infer damage from immunity, a windup, or an enemy's hit animation.
export function heroHitOutcome(before,after,result){
 if(Number.isFinite(before)&&Number.isFinite(after)&&before>after)return {kind:'hurt',amount:before-after};
 return result==='shield'?{kind:'shield',amount:0}:null;
}

export function createHeroHitFeedback(){
 let active=null,lastHP=null;
 function record(before,after,now,result){
  const outcome=heroHitOutcome(before,after,result);
  if(outcome)active={...outcome,at:now};
  return outcome;
 }
 function reset(){active=null;lastHP=null;}
 function observe(hp,now,{reset:changedScene=false}={}){
  if(changedScene)reset();
  const previous=lastHP;lastHP=hp;
  return record(previous,hp,now);
 }
 function sample(now){
  if(!active)return null;
  const age=now-active.at,life=active.kind==='hurt'?HIT_LIFE:SHIELD_LIFE;
  if(age<0||age>=life){active=null;return null;}
  return {...active,age,life};
 }
 function draw(ctx,p,size,now,{reduced=false,width=Infinity,height=Infinity}={}){
  const hit=sample(now);if(!hit)return null;
  const {kind,amount,age,life}=hit;
  const side=clamp(size*.26,24,52),sign=p.x+side+26>width?-1:1;
  const x=clamp(p.x+side*sign,20,width-20);
  const impactY=clamp(p.y-size*.52,18,height-18);
  const floatY=clamp(p.y-size*.81,34,height-20)-(reduced?0:15*age/life);
  const fade=clamp((life-age)/.22,0,1);
  ctx.save();ctx.globalAlpha=fade;
  if(kind==='shield'){
   const y=impactY;
   ctx.beginPath();ctx.moveTo(x,y-15);ctx.lineTo(x+13,y-10);ctx.lineTo(x+11,y+4);
   ctx.quadraticCurveTo(x+8,y+11,x,y+16);ctx.quadraticCurveTo(x-8,y+11,x-11,y+4);
   ctx.lineTo(x-13,y-10);ctx.closePath();ctx.fillStyle='#214761';ctx.fill();
   ctx.strokeStyle='#c0f1ff';ctx.lineWidth=2.5;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x-1,y+4);ctx.lineTo(x+6,y-4);ctx.stroke();
  }else{
   const sparkLife=reduced?.27:.2;
   if(age<sparkLife){
    ctx.globalAlpha=1-age/sparkLife;ctx.lineWidth=3;ctx.lineCap='round';
    for(let i=0;i<5;i++){
     const angle=i*Math.PI*2/5+Math.PI/10,len=9+(reduced?0:age*33),dx=Math.cos(angle),dy=Math.sin(angle);
     ctx.beginPath();ctx.moveTo(x+dx*len,impactY+dy*len);ctx.lineTo(x+dx*(len+7),impactY+dy*(len+7));ctx.strokeStyle=i%2?'#ff784e':'#ffc56b';ctx.stroke();
    }
    ctx.beginPath();ctx.arc(x,impactY,4.5,0,2*Math.PI);ctx.fillStyle='#fff0aa';ctx.fill();
   }
   ctx.globalAlpha=fade;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   ctx.font='800 23px system-ui, sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#472328';ctx.fillStyle='#ffb08a';
   const label='−'+amount;ctx.strokeText(label,x,floatY);ctx.fillText(label,x,floatY);
  }
  ctx.restore();return hit;
 }
 function tint(ctx,now,{reduced=false}={}){
  const hit=sample(now);
  if(hit?.kind!=='hurt'||hit.age>=FLASH_LIFE||reduced)return false;
  ctx.filter=damageRed;
  return true;
 }
 return {record,observe,draw,reset,sample,tint};
}
