import {CREATURE_FRAME_FITS} from './creatureFrameFits.mjs';
import {COASTAL_FRAME_FITS} from './coastalFrameFits.mjs';
import {drawIsolatedFrame,prepareIsolatedFrames} from './spriteFrameIsolation.mjs';
export function creatureFrameBank(image){const src=String(image.currentSrc||image.src||'').replace(/^https?:\/\/[^/]+/,'').split(/[?#]/)[0];return COASTAL_FRAME_FITS[src]||CREATURE_FRAME_FITS[src];}
export function drawCreatureFrame(ctx,image,frame,nominal,dest){return drawIsolatedFrame(ctx,image,creatureFrameBank(image),frame,nominal,dest);}
export async function prepareCreatureFrames(images,visit){const results=await Promise.all([...new Set(images)].filter(Boolean).map(image=>prepareIsolatedFrames(image,creatureFrameBank(image),visit)));return{frames:results.reduce((sum,result)=>sum+result.frames,0)};}
