// Sky-only creatures never enter ground encounters, night raids or rescue rewards.
const art=id=>`/assets/cultivation/coastal-wildlife-v1/${id}-portrait.webp`;
export const COASTAL_CREATURES={
 'cloud-owl':{name:'Cloud Owl',tier:'Wild',habitatOnly:true,skyOnly:true,singleArt:true,flying:true,hp:4,size:116,color:'#a4dfdf',portrait:art('cloud-owl'),reward:{crystal:1},clue:'Fly away from the wind!',skyMove:'bolt',skyRange:4.4,skyWindup:.9,skyRest:3.1,skySpeed:1.6,skyRadius:.6},
 'leaf-ray':{name:'Leaf Ray',tier:'Wild',habitatOnly:true,skyOnly:true,singleArt:true,flying:true,hp:4,size:124,color:'#bdd899',portrait:art('leaf-ray'),reward:{crystal:1},clue:'Move off the green line!',skyMove:'dash',skyRange:3.6,skyWindup:1,skyRest:3.2,skySpeed:1.9,skyRadius:.75},
 'sun-moth':{name:'Sun Moth',tier:'Wild',habitatOnly:true,skyOnly:true,singleArt:true,flying:true,hp:3,size:112,color:'#f4bc74',portrait:art('sun-moth'),reward:{crystal:1},clue:'Fly out of the gold ring!',skyMove:'pulse',skyRange:2.4,skyWindup:1.05,skyRest:3.5,skySpeed:1.5,skyRadius:2.1},
 'sky-ray':{name:'Sky Ray',tier:'Elite',habitatOnly:true,skyOnly:true,singleArt:true,flying:true,hp:12,size:164,color:'#9bdbea',portrait:art('sky-ray'),reward:{crystal:3},clue:'Watch the line, then the ring!',skyMove:'sweep',skyRange:4,skyWindup:1.3,skyRest:3.4,skySpeed:1.8,skyRadius:2.7},
};
const legacy={skyMove:'peck',skyRange:1.5,skyWindup:.42,skyRest:2.6,skySpeed:2.2,skyRadius:1.8,hp:3,tier:'Wild',color:'#f4bb70',reward:{crystal:1}};
export const skyProfile=o=>COASTAL_CREATURES[typeof o==='string'?o:o?.kind]||legacy;
export const skyRespawnDelay=o=>skyProfile(o).tier==='Elite'?300:120;
export const SKY_SCHOOLS=Object.freeze([
 ['cloud-owl','leaf-ray','mist-bat'],['sun-moth','scarlet-dragonfly','mist-bat'],
 ['cloud-owl','thunder-hawk','leaf-ray'],['sun-moth','cloud-owl','thunder-hawk'],
 ['leaf-ray','sun-moth','mist-bat'],['sky-ray','thunder-hawk','cloud-owl'],
 ['sun-moth','scarlet-dragonfly','leaf-ray'],['cloud-owl','sun-moth','thunder-hawk'],
]);
export function coastalSchool(x,y,elite=false){
 if(elite)return['sky-ray','thunder-hawk','cloud-owl'];
 if(y>=57)return['sun-moth','scarlet-dragonfly','cloud-owl'];
 if(x>=65)return['thunder-hawk','cloud-owl','sun-moth'];
 if(x<30)return['leaf-ray','mist-bat','sun-moth'];
 return['cloud-owl','leaf-ray','thunder-hawk'];
}
export function setSkyKind(o,kind){
 const profile=skyProfile(kind),full=o.hp===o.maxHp;
 Object.assign(o,{kind,maxHp:profile.hp,hp:full?profile.hp:Math.min(o.hp,profile.hp)});
}
export function claimSkyReward(s,o){
 if(o.hp>0||o.skyRewardClaimed||s.creative)return null;
 o.skyRewardClaimed=true;
 const reward=skyProfile(o).reward.crystal;
 s.materials.crystal+=reward;
 return `${COASTAL_CREATURES[o.kind]?.name||'Sky creature'} cleared! +${reward} crystal${reward===1?'':'s'}`;
}
