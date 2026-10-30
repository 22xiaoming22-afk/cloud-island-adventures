// Painted end-blown recorder pose, registered to the existing body cell.
// This is deliberately outfit-specific: do not recolour another outfit.
import {DERIVED_HEADS} from './characterIdentityFits';
import {drawCharacterIdentity,mappedIdentityRegion,type CharacterIdentity} from './characterIdentity';
export const FLUTE_ARTWORK='/assets/room/avatars/cloud-robes-flute-v1.png';
export function usesFluteArtwork(outfit:string,weapon:string,active:boolean){return outfit==='cloud-robes'&&weapon==='jade-flute'&&active;}
export function drawFluteArtwork(ctx:CanvasRenderingContext2D,image:HTMLImageElement,side:boolean,identity?:CharacterIdentity){
 const box=side?[1180,18,370,854]:[250,18,428,854],scale=494/box[3],w=box[2]*scale;
 const cx=side?240:280;ctx.drawImage(image,box[0],box[1],box[2],box[3],cx-w/2,18,w,494);
 const region=DERIVED_HEADS['cloud-robes-flute-v1.png']?.[side?1:0];if(identity&&region)drawCharacterIdentity(ctx,identity,mappedIdentityRegion(region,cx-w/2,18,scale));
}
