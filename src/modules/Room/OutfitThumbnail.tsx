import fits from './outfitThumbnailFits.json';
import {useId} from 'react';

/** Static shop presentation only; never changes the hero's runtime registration. */
export function OutfitThumbnail({id,image}:{id:string;image:string}) {
  const clip=useId();
  const fit=(fits as Record<string,{image:string;width:number;height:number;bounds:number[]}>)[id];
  if(!fit || fit.image!==image)return null;
  const [x,y,width,height]=fit.bounds;
  return <svg className="outfit-thumbnail" viewBox="0 0 120 180" aria-hidden="true" focusable="false">
    <svg x="4" y="4" width="112" height="172" viewBox={`${x} ${y} ${width} ${height}`} preserveAspectRatio="xMidYMax meet" overflow="hidden">
      <defs><clipPath id={clip}><rect x={x} y={y} width={width} height={height}/></clipPath></defs>
      <image href={image} width={fit.width} height={fit.height} clipPath={`url(#${clip})`}/>
    </svg>
  </svg>;
}
