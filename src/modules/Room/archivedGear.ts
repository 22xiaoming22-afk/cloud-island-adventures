// Keep original IDs and assets for old saves; these items are not playable.
const archived = new Set([
 "snow-crystal-wand", "rainbow-cloud-wand", "cloud-brush", "pearl-shell-wand",
 "sunflower-staff", "star-wand", "jade-bamboo-staff", "crane-signal-baton",
 "star-key-scepter", "dragon-hand-drum", "moon-telescope", "bamboo-rain-stick",
 "little-beekeeper", "sleeve-scarf-set",
 "jade-training-axe", "cloud-trident", "bamboo-training-mallet",
 "cloud-scoop", "lotus-hand-mirror", "lotus-sun-disc", "moon-scepter",
 "lotus-wand", "moon-magnifier", "moon-lantern", "moon-practice-sword",
 // Temporarily off the shelf; retain ownership IDs and artwork.
 "star-cape", "jade-silk-cape", "night-silk-cape", "rose-petal-cape",
 "snow-feather-cape", "autumn-leaf-cape", "ocean-wave-cape", "violet-moon-cape",
 "cloud-feather-mantle", "comet-ribbon-mantle",
]);
export const isActiveGear=(id:string)=>!archived.has(id);

export const availableOutfits=new Set(["cloud-robes","waterfall-jade-armor"]);
const availableHeads=new Set(["bamboo-hairband","silk-bow"]);
// Never delete existing IDs or strip ownership in save normalization.
export function isReleasedGear(id:string,slot:string){
 if(!isActiveGear(id))return false;
 if(slot==="outfit")return availableOutfits.has(id);
 if(slot==="head")return availableHeads.has(id);
 return slot!=="back"&&slot!=="shoes"&&slot!=="aura";
}
