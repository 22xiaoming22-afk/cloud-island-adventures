const alpha=(image,x,y)=>x<0||y<0||x>=image.width||y>=image.height?0:image.data[(y*image.width+x)*4+3];

// The neckline is not a rectangle. Measure the centre of the real painted
// neck and find its first stable contact with the cel's surviving collar.
// All positions are translations in source pixels; no part of the artwork
// changes proportion. The small search region excludes arms and weapons.
export function flightNeckPins(image,[x,y]){
 const pins=[];
 for(let sx=x-7;sx<=x+7;sx+=2){
  for(let sy=y+5;sy>=y-13;sy--){
   if(alpha(image,sx,sy)>=160&&alpha(image,sx,sy-2)>=160){pins.push([sx-x,sy-y]);break;}
  }
 }
 return pins;
}

export function flightNeckContact(body,pins,fit){
 const [neckX,neckY]=fit.neck,ratio=fit.densityRatio,mirror=fit.mirror?-1:1;
 if(pins.length<3)return {neck:fit.neck,contact:0};
 let choice=null;
 for(let dy=-7;dy<=14;dy++)for(let dx=-8;dx<=8;dx++){
  let connected=0,buried=0;
  for(const [px,py] of pins){
   const x=Math.round(neckX+dx+px*mirror*ratio),y=Math.round(neckY+dy+py*ratio);
   // Ignore loose pixels from sleeves or hair. A real collar stays solid
   // immediately below its connection line and is several pixels wide.
   if(alpha(body,x,y-1)>=144&&alpha(body,x,y+3)>=170&&alpha(body,x-1,y+3)>=144&&alpha(body,x+1,y+3)>=144)connected++;
   if(alpha(body,x,y-5)>=144)buried++;
  }
  const contact=connected/pins.length;
  if(contact<.5)continue;
  const rank=Math.abs(dx)*1.25+Math.abs(dy)*.72+Math.max(0,buried/pins.length-.36)*8+(1-contact)*4;
  if(!choice||rank<choice.rank)choice={neck:[neckX+dx,neckY+dy],contact,rank};
 }
 return choice??{neck:fit.neck,contact:0};
}
