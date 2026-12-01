// Cloud Robes boy only. These are layer boundaries and neck anchors on
// existing art, not joint transforms. Body, wrist and weapon cels stay intact.
// Idle uses a 362×327 canvas with the foot at (181,300), at attack-atlas scale.
const idle = {
 front:{neck:[183,153],edge:[128,38,223,38,222,124,220,134,205,144,196,148,190,157,174,157,166,148,145,144,130,127]},
 back:{neck:[181,149],edge:[125,38,226,38,226,117,222,121,221,129,227,133,227,140,217,145,201,148,193,153,172,153,156,149,140,146,125,132]},
 left:{neck:[172,149],edge:[124,39,232,39,230,117,208,136,197,141,193,145,177,148,169,154,165,152,165,146,146,145,131,131]},
 right:{neck:[190,149],edge:[126,39,234,39,237,132,218,144,201,147,197,154,188,154,181,147,170,145,165,141,155,138,130,117]},
};
// Attack coordinates are relative to each authored cell. The mask follows
// the skin/hair edge down to the collar and leaves the raised sleeve in place.
const strike = {
 front:[
  [186,125,[126,5,244,5,244,99,222,112,211,117,198,122,196,128,180,128,171,122,157,113,149,103,127,100]],
  [182,128,[124,5,243,5,243,94,227,109,209,117,196,123,192,130,178,130,168,122,157,115,138,104,124,96]],
  [188,127,[130,5,247,5,246,107,226,117,211,124,199,126,193,132,176,132,170,124,153,117,132,107]],
  [184,121,[123,1,245,1,245,98,224,103,206,113,197,117,193,124,177,124,170,117,150,109,124,100]],
 ],
 back:[
  [181,124,[119,5,242,5,240,102,222,112,211,119,194,124,175,126,155,120,136,107,119,91]],
  [177,118,[113,5,240,5,239,100,221,110,209,114,190,120,170,121,150,117,130,107,114,94]],
  [176,116,[112,5,235,5,234,97,214,106,202,114,187,119,165,119,148,114,129,102,114,87]],
  [183,108,[119,3,241,3,240,90,224,100,212,108,196,111,172,110,154,109,134,96,119,81]],
 ],
 left:[
  [164,125,[108,5,243,5,239,96,219,109,204,115,193,117,177,120,171,128,153,127,152,122,135,121,123,113,113,93]],
  [158,123,[105,6,236,6,234,95,212,106,201,115,186,119,170,122,165,127,149,126,146,121,132,118,117,111,108,92]],
  [152,121,[95,4,230,4,228,95,211,112,190,116,176,118,162,124,145,125,143,120,127,120,112,109,100,90]],
  [168,117,[112,2,244,2,242,94,225,107,205,110,191,113,177,120,158,121,154,115,137,115,122,104,112,88]],
 ],
 right:[
  [190,126,[106,5,233,5,244,89,241,115,222,122,205,122,201,129,184,129,173,121,159,120,143,115,126,107,114,93]],
  [188,124,[104,5,233,5,243,89,242,115,222,119,203,120,199,127,182,128,169,120,153,117,139,111,124,102,110,89]],
  [197,123,[115,5,243,5,249,93,246,115,231,121,211,121,206,126,190,127,178,120,164,118,146,111,131,103,118,89]],
  [189,117,[106,2,239,2,244,86,242,108,224,114,203,114,200,121,182,120,170,113,156,111,143,107,124,98,109,85]],
 ],
};
export function woodenFlightHeadFit(outfit,weapon,facing,frame){
 if(outfit!=='cloud-robes-boy'||!['practice','wooden-spirit-sword'].includes(weapon))return null;
 const bases=idle[facing],target=strike[facing]?.[frame];
 return bases&&target?{source:bases,neck:target.slice(0,2),edge:target[2]}:null;
}

const heads=new Map(),chests=new WeakMap();
function trace(brush,edge){
 brush.beginPath();
 for(let k=0;k<edge.length;k+=2){
  if(k===0)brush.moveTo(edge[k],edge[k+1]);
  else brush.lineTo(edge[k],edge[k+1]);
 }
 brush.closePath();
}
function layer(width,height){
 const bitmap=document.createElement('canvas');bitmap.width=width;bitmap.height=height;
 return bitmap.getContext('2d');
}

export function woodenFlightLayers(rider,cell,facing,fit,paintIdle){
 let head=heads.get(facing);
 if(!head){
  const brush=layer(362,327);
  trace(brush,fit.source.edge);brush.clip();
  if(!paintIdle(brush,{x:181,y:300},239.5/.94,facing))return null;
  head=brush.canvas;heads.set(facing,head);
 }
 const [x,y,w,h]=cell;
 let bank=chests.get(rider);if(!bank){bank=new Map();chests.set(rider,bank);}
 const key=x+':'+y;
 let chest=bank.get(key);
 if(!chest){
  const brush=layer(w,h);
  brush.drawImage(rider,x,y,w,h,0,0,w,h);
  brush.globalCompositeOperation='destination-out';
  trace(brush,fit.edge);brush.fill();
  chest=brush.canvas;bank.set(key,chest);
 }
 return {head,chest,dx:x+fit.neck[0]-fit.source.neck[0],dy:y+fit.neck[1]-fit.source.neck[1]};
}
