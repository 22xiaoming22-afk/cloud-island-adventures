// Only used by the unsaved artwork/interaction tour.
export function seedInvasionPreview(s,d){
 s.creative=false;s.hero={x:20,y:21};s.fox={...s.hero};
 for(let x=18;x<=22;x++)for(let y=17;y<=21;y++)s.tiles.set(`${x},${y}`,{floor:true,roof:true,...(x===20&&y===21?{gate:1}:{wall:0})});
 s.homestead.homes['20,21']={floors:1,furniture:[]};s.homestead.location={kind:'house',id:'20,21',floor:0,x:2,y:3};
 s.objects=[{id:'breach-preview',type:'slime',kind:'moss',raid:true,x:20,y:22,hp:4,maxHp:4,phase:0,rest:0}];
 Object.assign(d,{phase:'night',day:1,wave:1,hp:100,paused:false,time:4});d.damage.set('20,21',12);
}
