import {heroDisplayName} from './playerProfile.mjs';

const FONT='700 18px Inter, "Noto Sans TC", sans-serif';
const LINE_HEIGHT=22,PADDING=12,MARGIN=8;
const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
const bounded=(value,min,max)=>Math.max(min,Math.min(Math.max(min,max),value));
function measured(ctx,text){return ctx.measureText(text).width;}
function wrapped(ctx,text,available){
 const width=measured(ctx,text);if(width<=available)return[text];
 const parts=graphemes?[...graphemes.segment(text)].map(part=>part.segment):Array.from(text);
 const limit=Math.min(available,Math.ceil(width/Math.ceil(width/available))),lines=[];let line='';
 for(const part of parts){if(line&&measured(ctx,line+part)>limit){lines.push(line);line='';}line+=part;}
 if(line)lines.push(line);return lines;
}
function viewportSize(ctx,viewport){
 const transform=ctx.getTransform?.(),ratioX=Math.abs(transform?.a)||1,ratioY=Math.abs(transform?.d)||1;
 return{width:viewport?.width??(ctx.canvas?.width?ctx.canvas.width/ratioX:Infinity),height:viewport?.height??(ctx.canvas?.height?ctx.canvas.height/ratioY:Infinity)};
}

// Local display only: never put this name in a scene question, URL or request.
// The anchor is the bottom centre of the overhead card in CSS-screen pixels.
export function playerOverheadLayout(ctx,anchor,{name,hp,maxHp=5,creative=false,viewport}={}){
 const size=viewportSize(ctx,viewport),available=Math.max(36,size.width-MARGIN*2-PADDING*2);
 const displayName=heroDisplayName(name),maximum=Math.max(1,Number.isInteger(maxHp)?maxHp:5),health=Math.max(0,Math.min(maximum,Number.isFinite(hp)?hp:0));
 ctx.font=FONT;
 const nameLines=wrapped(ctx,displayName,available),hpText=`${creative?'Free Build · ':''}HP ${health} / ${maximum}`,hpLines=wrapped(ctx,hpText,available);
 const width=Math.min(size.width-MARGIN*2,Math.max(138,...[...nameLines,...hpLines].map(text=>measured(ctx,text)+PADDING*2)));
 const height=8+(nameLines.length+hpLines.length)*LINE_HEIGHT+6+10+8;
 const x=Number.isFinite(size.width)?bounded(anchor.x-width/2,MARGIN,size.width-MARGIN-width):anchor.x-width/2;
 const y=Number.isFinite(size.height)?bounded(anchor.y-height,MARGIN,size.height-MARGIN-height):anchor.y-height;
 return{name:displayName,nameLines,hpLines,hpText,health,maxHp:maximum,x,y,width,height,font:FONT,lineHeight:LINE_HEIGHT,padding:PADDING,bar:{x:x+PADDING,y:y+height-18,width:width-PADDING*2,height:10}};
}

export function drawPlayerOverhead(ctx,anchor,options={}){
 ctx.save();const box=playerOverheadLayout(ctx,anchor,options);
 ctx.fillStyle='#191b20f5';ctx.strokeStyle='#bda36d';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.roundRect(box.x,box.y,box.width,box.height,9);ctx.fill();ctx.stroke();
 ctx.font=box.font;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#f1ede5';
 let baseline=box.y+26;
 for(const text of box.nameLines){ctx.fillText(text,box.x+box.width/2,baseline);baseline+=box.lineHeight;}
 ctx.fillStyle='#ffffff';for(const text of box.hpLines){ctx.fillText(text,box.x+box.width/2,baseline);baseline+=box.lineHeight;}
 ctx.fillStyle='#515760';ctx.fillRect(box.bar.x,box.bar.y,box.bar.width,box.bar.height);
 ctx.fillStyle=options.hurt?'#ffc5ac':box.health<=2?'#ff9383':'#a9dcc0';ctx.fillRect(box.bar.x,box.bar.y,box.bar.width*box.health/box.maxHp,box.bar.height);
 ctx.restore();return box;
}
