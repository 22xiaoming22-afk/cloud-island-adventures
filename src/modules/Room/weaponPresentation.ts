// Shared room/outdoor/cave fits in the registered 512px character cell.
// Heights describe the full source artwork; grips are painted handle positions.
type Fit={height:number;grip:[number,number];front:number;side:number;carry:number;style:'cleave'|'thrust'|'cast'|'sweep'|'instrument'|'sword'|'carry'};
const fit=(height:number,x:number,y:number,front:number,side:number,carry:number,style:Fit['style']):Fit=>({height,grip:[x,y],front,side,carry,style});
export const WEAPON_PRESENTATION:Record<string,Fit>={
 'jade-training-axe':fit(265,.59,.72,-2.45,-1.90,0,'cleave'),
 'cloud-trident':fit(355,.50,.67,-.28,.32,.16,'thrust'),
 'lotus-ladle':fit(215,.50,.70,-.30,-.48,.20,'cast'),
 'moon-magnifier':fit(140,.50,.78,-.18,-.38,.32,'cast'),
 'bamboo-butterfly-net':fit(300,.50,.77,-.22,.36,.20,'sweep'),
 'crane-signal-baton':fit(165,.50,.78,-.38,-.65,.35,'cast'),
 'cloud-wood-paddle':fit(320,.50,.75,-.25,.42,.15,'cleave'),
 'star-key-scepter':fit(195,.50,.62,-.12,-.30,.32,'cast'),
 'lotus-sun-disc':fit(130,.50,.76,-.42,-.58,.40,'cast'),
 'dragon-hand-drum':fit(185,.50,.76,.10,.18,.18,'instrument'),
 'moon-telescope':fit(145,.50,.64,-.28,-.48,.34,'cast'),
 'bamboo-rain-stick':fit(150,.50,.53,.12,.30,.20,'instrument'),
 'cloud-scoop':fit(190,.50,.61,-.24,-.42,.22,'cast'),
 'jade-compass-staff':fit(335,.50,.64,-.28,.32,.16,'thrust'),
 'lotus-hand-mirror':fit(160,.50,.78,-.22,-.44,.36,'cast'),
 'ribbon-gym-baton':fit(245,.50,.65,-.30,-.50,.32,'sweep'),
 'moon-tambourine':fit(150,.50,.76,.12,.22,.22,'instrument'),
 'cloud-rake':fit(330,.50,.71,-.28,.32,.16,'thrust'),
 'silk-lantern-pole':fit(345,.35,.70,-.28,.32,.16,'thrust'),
 'pearl-maraca':fit(155,.50,.76,-.10,-.22,.26,'instrument'),
 'cloud-brush':fit(235,.50,.67,-.38,-.55,.30,'sweep'),
 'moon-scepter':fit(230,.50,.72,-.12,-.30,.35,'cast'),
 'lotus-rattle':fit(150,.50,.76,.08,.20,.22,'instrument'),
 'jade-flute':fit(190,.50,.27,-.08,-.12,.15,'instrument'),
 'bamboo-training-mallet':fit(245,.50,.74,.25,.42,.18,'cleave'),
 'crystal-tuning-fork':fit(200,.50,.74,-.12,-.32,.24,'instrument'),
 'pearl-hand-bell':fit(155,.50,.76,.05,.20,.22,'instrument'),
 'feather-whisk':fit(230,.50,.72,-.40,-.65,.26,'sweep'),
 'cloud-pinwheel':fit(200,.50,.76,-.12,-.34,.25,'sweep'),
 'pearl-shell-wand':fit(175,.50,.75,-.28,-.48,.35,'cast'),
 'sunflower-staff':fit(345,.50,.70,-.28,.32,.28,'thrust'),
 'snow-crystal-wand':fit(185,.50,.75,-.18,-.38,.35,'cast'),
 'rainbow-cloud-wand':fit(190,.50,.75,-.30,-.50,.34,'cast'),
 'amber-bell-staff':fit(315,.50,.69,-.12,.30,.26,'instrument'),
 'lotus-wand':fit(305,.50,.65,-.10,-.28,.30,'cast'),
 'star-wand':fit(165,.50,.75,-.28,-.46,.38,'cast'),
 'bamboo-sheath-sword':fit(265,.50,.84,3.05,2.90,0,'sword'),
 'moon-lantern':fit(180,.86,.245,0,.06,.10,'carry'),
 'wooden-spirit-sword':fit(280,.42,.665,3.2,3.05,0,'sword'),
 'jade-bamboo-staff':fit(365,.50,.52,-.28,.28,.28,'thrust'),
 'cloud-folding-fan':fit(150,.50,.69,-.95,-.95,0,'sweep'),
 'moon-practice-sword':fit(265,.50,.78,3.05,2.90,0,'sword'),
};
export function weaponPresentation(id:string){return WEAPON_PRESENTATION[id==='practice'?'wooden-spirit-sword':id];}
// Physical item size is independent of attack progress, facing and walking.
// Pose code may rotate or move the grip; it must not grow the held object.
export function weaponRenderHeight(id:string,fallback:number,customHeight?:number){
 const height=customHeight??weaponPresentation(id)?.height??fallback;
 return Number.isFinite(height)&&height>0?height:180;
}
