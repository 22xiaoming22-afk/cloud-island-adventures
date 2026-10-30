// Island progression is separate from English Grade and from shop currency.
export function normalizeAdventureLevel(raw){
 const n=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,100000):0;
 return {xp:n(raw?.xp),kills:n(raw?.kills),built:n(raw?.built),visited:n(raw?.visited),returns:Object.fromEntries(['1','2','3','test'].map(slot=>[slot,n(raw?.returns?.[slot])])),speaking:Array.isArray(raw?.speaking)?[...new Set(raw.speaking.filter(v=>typeof v==='string'&&/^(?:[123]|test):spirit-[a-z0-9-]+$/.test(v)&&v.length<120))].slice(0,1200):[]};
}
export function levelInfo(xp){let level=1,base=0;while(level<10&&xp>=base+level*80){base+=level*80;level++;}return {level,progress:xp-base,needed:level===10?0:level*80};}
export function advanceAdventureLevel(s){
 s.adventureLevel??=normalizeAdventureLevel();const p=s.adventureLevel,before=levelInfo(p.xp).level;
 const slot=s.backpack?.slot;
 if(slot)for(const spirit of s.backpack.spirits||[]){const id=slot+':'+spirit.id;if(!p.speaking.includes(id)){p.speaking.push(id);p.xp+=60;}}
 p.returns??={};
 if(['1','2','3','test'].includes(slot)&&Number.isSafeInteger(s.backpack.speakingReturnVisits)){
  const count=Math.max(0,Math.min(100000,s.backpack.speakingReturnVisits)),previous=p.returns[slot]||0;
  p.xp=Math.min(100000,p.xp+Math.max(0,count-previous)*20);p.returns[slot]=Math.max(previous,count);
 }
 const kills=Math.min(60,Math.max(0,s.defeated||0)),built=Math.min(20,Math.max(0,s.built||0)),visited=s.exploration?.visited?.length||0;
 if(!s.creative){p.xp+=Math.max(0,kills-p.kills)*2+Math.max(0,built-p.built)+Math.max(0,visited-p.visited)*8;}
 p.kills=Math.max(p.kills,kills);p.built=Math.max(p.built,built);p.visited=Math.max(p.visited,visited);
 const after=levelInfo(p.xp).level;
 if(after>before){s.materials.wood+=5*(after-before);s.materials.stone+=2*(after-before);}
 return after>before?`Level ${after}! +${5*(after-before)} wood · +${2*(after-before)} stone`:null;
}
export function mountAdventureLevel(getState,notify){
 const badge=document.createElement('span');badge.id='adventure-level';badge.style.cssText='font:600 12px Inter, Noto Sans TC, sans-serif;padding:5px 9px;border-radius:20px;background:#f5e8bd;color:#244b3a;white-space:nowrap';
 const host=document.getElementById('health');host?.insertAdjacentElement('afterend',badge);
 return()=>{const s=getState(),reward=advanceAdventureLevel(s),info=levelInfo(s.adventureLevel.xp);badge.textContent=`Lv. ${info.level}`;badge.title=info.needed?`${info.progress} / ${info.needed} XP · Rescue friends to grow!`:'Adventure level complete!';badge.setAttribute('aria-label',`Adventure level ${info.level}`);if(reward)notify(reward);};
}
