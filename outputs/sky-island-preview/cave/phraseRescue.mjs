import {caveLayout,caveSight} from './caveEngine.mjs';
// These three in-world encounters are separate from the repeatable practice bank.
export const encounters=Object.freeze({
 'glow-grotto':{id:'tail-light',name:'Glowtail',audio:'/assets/cultivation/speech-mini-v1/9f7d184fc2bea84123fd7faa.wav',scene:'My tail light is too weak. I cannot see the way out.',prompt:'What can you say to help?',choices:[['pack','Put the lantern away.'],['guide','Here is a lantern.'],['wait','Wait here in the dark.']],answer:'guide',clue:'Glowtail needs light to see the path.'},
 'crystal-hollow':{id:'gentle-path',name:'Crystal Pip',audio:'/assets/cultivation/speech-mini-v1/791794cc58ed5653055f54d0.wav',scene:'My paw hurts. One path has sharp crystals. The other has smooth stones.',prompt:'How can we get out safely?',choices:[['run','Run across the sharp crystals.'],['jump','Jump from crystal to crystal.'],['walk','Take the smooth stone path.']],answer:'walk',clue:'Which path will be gentle on a sore paw?'},
 'moss-den':{id:'soften-vine',name:'Moss Puff',audio:'/assets/cultivation/speech-mini-v1/ba82741c8ce02d29dd770035.wav',scene:'A dry vine is holding my tail. Pulling makes it tighter. Water makes it soft.',prompt:'What should we do?',choices:[['pour','Pour water, then loosen it gently.'],['pull','Pull the tail harder.'],['dry','Keep the vine dry.']],answer:'pour',clue:'Think about what makes the vine soft.'}
});
export function nearbyRescue(cave,progress){
 const q=cave&&Object.hasOwn(encounters,cave.id)&&encounters[cave.id];
 if(!q||!(cave.run?.hp>0)||progress?.rescued?.includes(cave.id))return null;
 const layout=caveLayout(cave.id),h=cave.run.hero,f=layout.friend;
 return Math.hypot(h.x-f.x,h.y-f.y)<=2.3&&caveSight(h,f,layout)?q:null;
}
