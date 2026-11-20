import {starSwordDepthProfile} from './starSwordDepth.mjs';

// Landmarks inspected on an 800px-wide view of each transparent atlas. Tuples
// are centre X, the supporting sole Y, anatomical left fist X/Y, head X/Y.
// Register one scale per atlas; never resize or blend individual bodies.
const atlases={
 'cloud-robes:boy:front':'/assets/room/avatars/shared-walk-cloud-robes-boy-front-v1.webp',
 'cloud-robes:girl:front':'/assets/room/avatars/shared-walk-cloud-robes-girl-front-v2.webp',
 'water-armor:boy:front':'/assets/room/avatars/shared-walk-water-armor-boy-front-v1.webp',
 'water-armor:girl:front':'/assets/room/avatars/shared-walk-water-armor-girl-front-v1.webp',
 'cloud-robes:boy:side':'/assets/room/avatars/shared-walk-cloud-robes-boy-sides-v1.webp',
 'cloud-robes:girl:side':'/assets/room/avatars/shared-walk-cloud-robes-girl-sides-v1.webp',
};
function register(outfit,gender,dir,density,points){
 const front=dir==='front',dimensions=front?[1254,1254]:[1774,887];
 const k=dimensions[0]/800;
 const frames=points.map(([x,y,gx,gy,hx,hy],i)=>{
  const col=front?i%2:i,row=front?Math.floor(i/2):Number(dir==='right');
  const dx=Math.round(col*dimensions[0]/(front?2:4)),dy=Math.round(row*dimensions[1]/2);
  return [x*k-dx,y*k-dy,gx*k-dx,gy*k-dy,hx*k-dx,hy*k-dy].map(Math.round);
 });
 return{image:atlases[outfit+':'+gender+':'+(front?'front':'side')],dimensions,density,frames};
}
export const sharedWalkRegistrations = Object.fromEntries([
 ['cloud-robes','boy','front',653,[[204,379,275,227,202,77],[601,368,676,227,604,77],[201,769,263,615,200,477],[598,759,661,608,602,477]]],
 ['cloud-robes','girl','front',641,[[206,370,269,226,207,77],[605,354,670,231,606,77],[199,780,269,628,201,475],[604,756,661,606,606,477]]],
 ['water-armor','boy','front',650,[[201,368,277,230,202,73],[604,346,672,230,603,73],[201,770,261,606,201,473],[601,746,655,603,603,473]]],
 ['water-armor','girl','front',642,[[204,359,277,225,207,77],[606,341,676,226,609,77],[202,760,264,610,208,477],[606,749,659,609,608,477]]],
 ['cloud-robes','boy','left',496,[[104,191,136,120,104,38],[300,191,334,122,303,38],[503,190,542,120,504,38],[703,193,733,121,708,38]]],
 ['cloud-robes','boy','right',496,[[104,391,141,312,109,239],[303,391,342,311,308,239],[505,392,545,312,507,239],[705,392,743,313,711,239]]],
 ['cloud-robes','girl','left',496,[[92,191,128,123,100,39],[301,191,323,122,302,39],[496,192,531,123,501,39],[701,193,715,126,703,39]]],
 ['cloud-robes','girl','right',496,[[100,392,141,312,101,238],[302,392,341,315,303,238],[504,392,542,313,505,238],[709,392,741,315,706,238]]],
].map(args=>[args.slice(0,3).join(':'),register(...args)]));

// Full planted poses already painted for these characters, registered against
// the matching walking atlas by hair span, sole and grip. Reuse the figures for
// all compatible tools, without slicing the head or changing any body pixels.
const stands={
 'cloud-robes:boy':{front:[541,0],back:[556,0],left:[526,0,[190,465,257,292,196,96]],right:[534,0,[207,465,280,272,198,96]]},
 'cloud-robes:girl':{front:[533,0],back:[574,3,[184,482,98,312,185,117]],left:[535,0,[187,485,263,313,203,102]],right:[535,0,[201,485,273,291,177,101]]},
 'water-armor:boy':{front:[539,0],back:[536,0],left:[531,0,[201,458,246,302,213,105]],right:[530,0,[212,457,160,305,198,105]]},
 'water-armor:girl':{front:[542,0],back:[555,3],left:[578,0,[201,493,137,321,228,112]],right:[568,0,[190,491,140,324,179,111]]},
};
const sideStands={
 'cloud-robes:boy':'/assets/room/avatars/star-sword-cloud-robes-boy-sides-v1.webp',
 'cloud-robes:girl':'/assets/room/avatars/star-sword-cloud-robes-girl-sides-v1.webp',
 'water-armor:boy':'/assets/room/avatars/star-sword-water-armor-boy-sides-v1.webp',
 'water-armor:girl':'/assets/room/avatars/star-sword-water-armor-girl-sides-v1.webp',
};
export const sharedIdleRegistrations=Object.fromEntries(Object.entries(stands).flatMap(([key,dirs])=>{
 const [outfit,gender]=key.split(':'),depth=starSwordDepthProfile(outfit,gender);
 return Object.entries(dirs).map(([facing,[density,frame,pose]])=>{
  const row=facing==='right'||facing==='back'?512:0;
  const image=facing==='left'||facing==='right'?sideStands[key]:depth.image;
  return [key+':'+facing,{image,dimensions:[1536,1024],density,frames:[pose??depth[facing][frame]],cel:()=>[frame*384,row,384,512]}];
 });
}));
