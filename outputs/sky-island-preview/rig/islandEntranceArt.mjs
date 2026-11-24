import {adventureArtwork} from './decodedArtwork.mjs';
import {createLazyArtwork} from './lazyArtwork.mjs';
import {islandEntranceWebP} from './entryAtlas.mjs';
import {SNOW_REQUIRED_ART} from './snowPreparation.mjs';

const entrances=[
 {id:'cave',image:islandEntranceWebP.cave,fallback:'/assets/cultivation/cave-entrance-v2.png'},
 {id:'snow',image:islandEntranceWebP.snow,fallback:SNOW_REQUIRED_ART.portal},
];
const originals=new Map(entrances.map(({image,fallback})=>[image,fallback]));
const entrancesArt=createLazyArtwork(
 url=>adventureArtwork.load(url,11).catch(()=>adventureArtwork.load(originals.get(url),11)),
 entrances,
);

export const islandEntranceArt=entrancesArt.get;
export function warmIslandEntrances(){
 for(const {id} of entrances)islandEntranceArt(id);
}
