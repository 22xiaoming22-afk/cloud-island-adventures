import {adventureArtwork} from './decodedArtwork.mjs';
import {createThumbnailLoader} from './thumbnailLoader.mjs';

const ATLAS_URL='/assets/room/cloudhaven-preview/village-props-v1.png';
const PICTURE_WIDTH=224,PICTURE_HEIGHT=160;
const pictures=new WeakMap();
const scenes={
 forest:{sky:'#eef5df',ground:'#dce9c7',accent:'#83a873'},
 ruins:{sky:'#f6f0e4',ground:'#e4dbc5',accent:'#b1a385'},
 lake:{sky:'#eaf5f8',ground:'#cce8e9',accent:'#83b5c5'},
 highlands:{sky:'#edf1fa',ground:'#dce4ed',accent:'#a5b4cc'},
 wildwood:{sky:'#e8f1e6',ground:'#cedfce',accent:'#639381'},
 south:{sky:'#fff7df',ground:'#eee9c1',accent:'#cfb96e'},
};

// Keep this identical to prop() on the map: one cell of the existing 3 × 3 atlas.
// In particular, Sun Garden is the same prop 8 lantern, not a new garden building.
export function landmarkSpriteRegion(landmark,width,height){
 if(!Number.isInteger(landmark?.prop)||landmark.prop<0||landmark.prop>8)throw new RangeError('Unknown landmark sprite.');
 if(!(width>0&&height>0))throw new RangeError('Landmark artwork has no size.');
 const w=width/3,h=height/3;
 return [landmark.prop%3*w,Math.floor(landmark.prop/3)*h,w,h];
}

function ellipse(ctx,x,y,rx,ry,color){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}

function flower(ctx,x,y,color){
 ctx.strokeStyle='#86a26f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y+5);ctx.lineTo(x,y-2);ctx.stroke();
 for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;ellipse(ctx,x+Math.cos(angle)*2.6,y-3+Math.sin(angle)*2.6,2,2,color);}
 ellipse(ctx,x,y-3,1.7,1.7,'#e4bd5a');
}

function sceneGround(ctx,landmark,palette){
 ellipse(ctx,112,140,90,15,palette.ground);
 if(landmark.id==='lake'){
  // The lantern really stands beside the lake; small ripples only set the mood.
  ctx.strokeStyle=palette.accent+'80';ctx.lineWidth=1;
  for(const[x,y,rx]of [[64,135,22],[158,141,28]]){ctx.beginPath();ctx.ellipse(x,y,rx,3,0,0,Math.PI);ctx.stroke();}
 }else if(landmark.id==='ruins'){
  ctx.strokeStyle=palette.accent+'70';ctx.lineWidth=1;
  for(const[x,y]of [[57,138],[173,141]]){ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x,y-4);ctx.lineTo(x+10,y);ctx.lineTo(x,y+4);ctx.closePath();ctx.stroke();}
 }else if(['forest','wildwood'].includes(landmark.id)){
  ctx.strokeStyle=palette.accent+'85';ctx.lineWidth=1.3;
  for(const[x,y]of [[52,142],[173,139],[160,148]]){ctx.beginPath();ctx.moveTo(x-3,y-5);ctx.lineTo(x,y);ctx.lineTo(x+3,y-4);ctx.stroke();}
 }else if(landmark.id==='highlands'){
  ellipse(ctx,64,138,10,3,palette.accent+'66');ellipse(ctx,166,146,14,4,palette.accent+'66');
 }
}

function renderPicture(image,landmark,makeCanvas){
 const layer=makeCanvas();layer.width=PICTURE_WIDTH;layer.height=PICTURE_HEIGHT;
 const ctx=layer.getContext('2d');if(!ctx)return null;
 const palette=scenes[landmark.id]||scenes.forest;
 const gradient=ctx.createLinearGradient(0,0,0,PICTURE_HEIGHT);gradient.addColorStop(0,palette.sky);gradient.addColorStop(1,'#fffdf6');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,PICTURE_WIDTH,PICTURE_HEIGHT);
 sceneGround(ctx,landmark,palette);
 const [sx,sy,sw,sh]=landmarkSpriteRegion(landmark,image.naturalWidth||image.width,image.naturalHeight||image.height);
 const height=landmark.prop<2?146:landmark.prop===7?142:landmark.prop===4?136:132;
 const width=height*sw/sh;
 ctx.drawImage(image,sx,sy,sw,sh,(PICTURE_WIDTH-width)/2,148-height,width,height);
 if(landmark.id==='south'){
  // Flowers surround the existing lantern; its map identity stays unchanged.
  for(const[x,y,color]of [[54,138,'#f0beae'],[72,149,'#f7e3a0'],[167,136,'#edc2d2'],[157,151,'#f5deb0']])flower(ctx,x,y,color);
 }
 return layer;
}

// Six bounded, small pictures are cached against the shared decoded image.
// Status changes never resample the original high-resolution atlas.
export function drawLandmarkPicture(target,image,landmark,makeCanvas=()=>target.ownerDocument.createElement('canvas')){
 const ctx=target.getContext('2d');if(!ctx)return false;
 let bank=pictures.get(image);if(!bank){bank=new Map();pictures.set(image,bank);}
 const key=landmark.id+':'+landmark.prop;
 let picture=bank.get(key);
 if(!picture){picture=renderPicture(image,landmark,makeCanvas);if(!picture)return false;if(bank.size>=12)bank.delete(bank.keys().next().value);bank.set(key,picture);}
 const scale=Math.min(target.width/PICTURE_WIDTH,target.height/PICTURE_HEIGHT),width=PICTURE_WIDTH*scale,height=PICTURE_HEIGHT*scale;
 ctx.clearRect(0,0,target.width,target.height);
 ctx.drawImage(picture,(target.width-width)/2,(target.height-height)/2,width,height);
 target.dataset.previewReady='true';return true;
}

export function createLandmarkCards({artwork=adventureArtwork,Observer=globalThis.IntersectionObserver}={}){
 const nodes=new WeakMap();
 // Observing a hidden card does not request or decode its atlas. Once visible,
 // the request joins the same decodedArtwork promise already used by the map.
 const loader=createThumbnailLoader(url=>artwork.load(url,1),Observer);
 function updateLandmarkButton(button,landmark,visited){
  const entry=nodes.get(button);if(!entry||entry.id!==landmark.id)return false;
  entry.visited=Boolean(visited);
  entry.status.textContent=entry.visited?'✓ Discovered':'◇ Not found';
  entry.status.dataset.discovered=String(entry.visited);
  button.setAttribute('aria-label',landmark.name+', '+(entry.visited?'discovered place':'place not found')+'. Go here.');
  return true;
 }
 function decorateLandmarkButton(button,landmark){
  const existing=nodes.get(button);
  if(existing&&existing.id===landmark.id&&existing.prop===landmark.prop){existing.title.textContent=landmark.name;updateLandmarkButton(button,landmark,existing.visited);return button;}
  const doc=button.ownerDocument,picture=doc.createElement('canvas'),copy=doc.createElement('span'),title=doc.createElement('span'),status=doc.createElement('span');
  picture.className='landmark-picture';picture.width=PICTURE_WIDTH;picture.height=PICTURE_HEIGHT;picture.setAttribute('aria-hidden','true');picture.dataset.landmarkProp=String(landmark.prop);
  copy.className='landmark-copy';title.className='landmark-title';title.textContent=landmark.name;status.className='landmark-status';
  status.title='Finding a place does not finish a mission.';
  copy.append(title,status);button.replaceChildren(picture,copy);
  button.classList.add('landmark-card');button.dataset.landmark=landmark.id;button.dataset.landmarkScene=landmark.id;
  nodes.set(button,{id:landmark.id,prop:landmark.prop,picture,title,status,visited:false});
  updateLandmarkButton(button,landmark,false);
  loader.watch(picture,ATLAS_URL,image=>drawLandmarkPicture(picture,image,landmark));
  // Do not replace onclick: the existing route and pause behavior owns travel.
  return button;
 }
 return {decorateLandmarkButton,updateLandmarkButton};
}

const landmarkCards=createLandmarkCards();
export const decorateLandmarkButton=landmarkCards.decorateLandmarkButton;
export const updateLandmarkButton=landmarkCards.updateLandmarkButton;
