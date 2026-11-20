import {supplementalGear} from './supplementalPaintedGear.mjs';
import {warmStarSwordSide} from './starSwordSide.mjs';

// Only exact, unmodified outfit/weapon pairs may use complete painted figures.
// Each row has three keys at one fixed scale, anchored at the soles.
const profiles={
 'cloud-wood':{height:354, rows:{
  front:[[0,140,386,258,405],[1,132,361,258,374],[2,136,382,268,402]],
  right:[[3,147,386,286,405],[4,131,362,296,378],[5,126,382,235,402]],
  back:[[6,114,384,245,403],[7,113,361,280,374],[8,115,382,260,402]],
 }},
};
const images=new Map();
// Source cell is 362 px wide and packed at 256 px, keeping scale fixed.
// Offsets locate the planted-foot midpoint rather than the moving silhouette.
const phoenixGroundX={
 front:[223,228,221],back:[172,154,156],left:[163,172,174],right:[131,103,111],
};
const directionColumns={front:0,back:1,left:2,right:3};
// The sheets are packed at a single density, registered to the foot midpoint
// at (128, 250.5) in every 256×256 cell. Each direction was fitted separately.
const fittedWood={
 'quilted-samue':{height:157,url:'/assets/room/avatars/redraw-boy-quilted-samue-wood-v1.webp'},
 'apron-cook':{height:165,url:'/assets/room/avatars/redraw-boy-apron-cook-wood-v1.webp'},
 'sailor-suit':{height:164,url:'/assets/room/avatars/redraw-boy-sailor-suit-wood-v1.webp'},
 'garden-overalls':{height:159,url:'/assets/room/avatars/redraw-boy-garden-overalls-wood-v1.webp'},
};
const girlJadeWood='girl-jade-wood';
const girlJadeWoodHeights=[[149,151,143,149],[147,146,146,145],[165,162,166,162]];
// Independently drawn sheets registered to a common foot anchor. Heights are
// measured from the crown, not from a raised weapon or the sprite's bounding box.
const registeredProfiles={
 ...supplementalGear,
 'girl-waterfall-jade-armor:sky-seal-sword':{url:'/assets/room/avatars/redraw-girl-jade-star-sword-registered-v1.webp',heights:[[155,154,155,155],[145,145,146,148],[162,163,166,166]],dip:0.96,bodyAtlas:true,handImage:'/assets/cultivation/realm-swords-worn-v2.png'},
 'girl-phoenix-robes:jade-training-axe':{url:'/assets/room/avatars/redraw-girl-phoenix-axe-registered-v1.webp',heights:[[157,155,157,156],[143,145,145,145],[157,154,157,159]],dip:0.96},
 'girl-phoenix-robes:moon-practice-sword':{url:'/assets/room/avatars/redraw-girl-phoenix-moon-sword-registered-v1.webp',heights:[[161,158,157,161],[151,146,149,149],[166,162,164,164]],dip:0.96},
 'girl-phoenix-robes:lotus-wand':{url:'/assets/room/avatars/redraw-girl-phoenix-lotus-wand-registered-v1.webp',heights:[[157,156,157,157],[156,154,154,151],[159,159,158,159]],dip:1},
 'boy-jade-swordsman:wood:head=tea-leaf-fascinator':{url:'/assets/room/avatars/redraw-boy-tea-leaf-fascinator-registered-v1.webp',heights:[[162,162,162,163],[162,162,161,161],[174,169,171,174]],dip:0.96},
 'boy-jade-swordsman:wood:back=little-dragon-kite':{url:'/assets/room/avatars/redraw-boy-little-dragon-kite-registered-v1.webp',heights:[[159,151,154,156],[159,153,155,154],[169,160,163,165]],dip:0.96},
 'boy-jade-swordsman:wood:shoes=moon-chelsea-boots':{url:'/assets/room/avatars/redraw-boy-moon-chelsea-boots-registered-v1.webp',heights:[[161,164,161,166],[162,161,157,162],[173,173,168,174]],dip:0.96},
 'boy-jade-swordsman:wood:aura=cloud-aura':{url:'/assets/room/avatars/redraw-boy-cloud-aura-registered-v1.webp',heights:[[158,162,161,160],[158,159,157,158],[172,160,168,173]],dip:0.96},
 'boy-jade-swordsman:bamboo-training-mallet':{url:'/assets/room/avatars/redraw-boy-sage-bamboo-training-mallet-registered-v1.webp',heights:[[164,163,164,164],[155,153,153,152],[173,170,170,170]],dip:0.96},
 'boy-jade-swordsman:moon-lantern':{url:'/assets/room/avatars/redraw-boy-sage-moon-lantern-registered-v1.webp',heights:[[159,160,164,163],[162,159,162,162],[173,169,172,175]],dip:1},
 'girl-jade-swordsman:wood:head=tea-leaf-fascinator':{url:'/assets/room/avatars/redraw-girl-tea-leaf-fascinator-registered-v1.webp',heights:[[174,176,175,176],[160,167,162,164],[181,183,183,183]],dip:0.96},
 'girl-jade-swordsman:wood:back=little-dragon-kite':{url:'/assets/room/avatars/redraw-girl-little-dragon-kite-registered-v1.webp',heights:[[180,176,176,176],[167,166,164,164],[181,184,184,184]],dip:0.96},
 'girl-jade-swordsman:wood:shoes=moon-chelsea-boots':{url:'/assets/room/avatars/redraw-girl-moon-chelsea-boots-registered-v1.webp',heights:[[181,176,177,177],[169,167,166,164],[182,183,186,186]],dip:0.96},
 'girl-jade-swordsman:wood:aura=cloud-aura':{url:'/assets/room/avatars/redraw-girl-cloud-aura-registered-v1.webp',heights:[[174,174,174,175],[159,166,164,163],[185,183,188,183]],dip:0.96},
 'girl-jade-swordsman:bamboo-training-mallet':{url:'/assets/room/avatars/redraw-girl-sage-bamboo-training-mallet-registered-v1.webp',heights:[[184,182,180,183],[162,162,157,159],[186,185,186,186]],dip:0.96},
 'girl-jade-swordsman:moon-lantern':{url:'/assets/room/avatars/redraw-girl-sage-moon-lantern-registered-v1.webp',heights:[[180,178,179,181],[166,161,165,161],[186,185,185,182]],dip:1},
 'boy-storybook-pajamas:wood':{url:'/assets/room/avatars/redraw-boy-storybook-pajamas-wood-v1.webp',heights:[[156,150,153,150],[149,148,149,143],[159,157,162,162]],dip:.96},
 'boy-workshop-smock:wood':{url:'/assets/room/avatars/redraw-boy-workshop-smock-wood-v1.webp',heights:[[154,153,150,152],[148,146,140,138],[161,160,162,161]],dip:.96},
 'boy-cloud-raincoat:wood':{url:'/assets/room/avatars/redraw-boy-cloud-raincoat-wood-v1.webp',heights:[[160,161,155,155],[150,151,150,155],[177,175,172,178]],dip:.96},
 'girl-nomad-vest:wood':{url:'/assets/room/avatars/redraw-girl-nomad-vest-wood-v1.webp',heights:[[148,149,152,152],[133,131,142,143],[156,162,163,163]],dip:.96},
 'boy-kungfu-jumpsuit:wood':{url:'/assets/room/avatars/redraw-boy-kungfu-jumpsuit-wood-v1.webp',heights:[[173,169,166,173],[155,155,154,149],[186,187,186,188]],dip:.96},
 'girl-kungfu-jumpsuit:wood':{url:'/assets/room/avatars/redraw-girl-kungfu-jumpsuit-wood-v1.webp',heights:[[149,150,155,152],[155,152,155,154],[161,163,169,168]],dip:.96},
 'boy-trail-tunic:wood':{url:'/assets/room/avatars/redraw-boy-trail-tunic-wood-v1.webp',heights:[[148,152,152,152],[146,150,151,150],[168,168,169,162]],dip:.96},
 'girl-patchwork-poncho:wood':{url:'/assets/room/avatars/redraw-girl-patchwork-poncho-wood-v1.webp',heights:[[182,181,178,177],[170,168,166,171],[188,184,190,190]],dip:.96},
 'girl-storybook-pajamas:wood':{url:'/assets/room/avatars/redraw-girl-storybook-pajamas-wood-v1.webp',heights:[[174,174,176,176],[164,162,165,162],[186,188,185,185]],dip:.96},
 'boy-festival-hanfu:wood':{url:'/assets/room/avatars/redraw-boy-festival-hanfu-wood-v1.webp',heights:[[183,181,186,186],[170,171,169,167],[194,193,195,192]],dip:.96},
 'boy-riding-jacket:wood':{url:'/assets/room/avatars/redraw-boy-riding-jacket-wood-v1.webp',heights:[[169,166,167,164],[164,162,163,155],[187,183,186,187]],dip:.96},
 'girl-festival-hanfu:wood':{url:'/assets/room/avatars/redraw-girl-festival-hanfu-wood-v1.webp',heights:[[176,176,178,175],[163,162,162,161],[188,188,190,190]],dip:.96},
 'girl-workshop-smock:wood':{url:'/assets/room/avatars/redraw-girl-workshop-smock-wood-v1.webp',heights:[[166,166,169,167],[159,158,161,157],[183,183,185,183]],dip:.96},
 'girl-riding-jacket:wood':{url:'/assets/room/avatars/redraw-girl-riding-jacket-wood-v1.webp',heights:[[160,160,161,162],[166,164,164,166],[184,189,188,189]],dip:.96},
 'girl-cloud-raincoat:wood':{url:'/assets/room/avatars/redraw-girl-cloud-raincoat-wood-v1.webp',heights:[[172,173,173,172],[157,163,164,164],[181,186,185,185]],dip:.96},
 'boy-nomad-vest:wood':{url:'/assets/room/avatars/redraw-boy-nomad-vest-wood-v1.webp',heights:[[181,182,182,183],[161,161,162,164],[188,189,192,193]],dip:.96},
 'boy-festival-drummer:wood':{url:'/assets/room/avatars/redraw-boy-festival-drummer-wood-v1.webp',heights:[[178,178,182,174],[168,160,165,168],[190,192,187,193]],dip:.96},
 'girl-festival-drummer:wood':{url:'/assets/room/avatars/redraw-girl-festival-drummer-wood-v1.webp',heights:[[180,182,183,181],[171,172,170,169],[189,185,186,184]],dip:.96},
 'boy-jade-armor:wood':{url:'/assets/room/avatars/redraw-boy-jade-armor-wood-v1.webp',heights:[[169,164,169,170],[155,151,155,152],[183,180,181,183]],dip:.96},
 'boy-winter-coat:wood':{url:'/assets/room/avatars/redraw-boy-winter-coat-wood-v1.webp',heights:[[185,180,180,184],[168,162,164,164],[193,193,193,193]],dip:.96},
 'girl-winter-coat:wood':{url:'/assets/room/avatars/redraw-girl-winter-coat-wood-v1.webp',heights:[[177,177,179,178],[169,167,169,169],[186,189,188,189]],dip:.96},
 'girl-jade-armor:wood':{url:'/assets/room/avatars/redraw-girl-jade-armor-wood-v1.webp',heights:[[165,165,171,169],[162,160,164,164],[186,186,194,190]],dip:.96},
 'girl-trail-tunic:wood':{url:'/assets/room/avatars/redraw-girl-trail-tunic-wood-v1.webp',heights:[[171,171,166,166],[169,166,164,164],[189,186,186,186]],dip:.96},
 'boy-patchwork-poncho:wood':{url:'/assets/room/avatars/redraw-boy-patchwork-poncho-wood-v1.webp',heights:[[169,162,171,169],[161,156,158,159],[188,184,186,186]],dip:.96},
 'boy-martial-wrap:wood':{url:'/assets/room/avatars/redraw-boy-martial-wrap-wood-v1.webp',heights:[[187,184,184,186],[168,167,166,165],[188,187,187,188]],dip:.96},
 'girl-martial-wrap:wood':{url:'/assets/room/avatars/redraw-girl-martial-wrap-wood-v1.webp',heights:[[174,173,173,173],[178,178,178,178],[188,190,188,191]],dip:.96},
 'boy-cloud-suspender-set:wood':{url:'/assets/room/avatars/redraw-boy-cloud-suspender-set-wood-v1.webp',heights:[[178,178,177,178],[165,160,162,161],[192,192,193,193]],dip:.96},
 'girl-cloud-suspender-set:wood':{url:'/assets/room/avatars/redraw-girl-cloud-suspender-set-wood-v1.webp',heights:[[169,165,168,164],[156,155,157,156],[185,182,184,182]],dip:.96},
 'girl-bell-sleeve-suit:wood':{url:'/assets/room/avatars/redraw-girl-bell-sleeve-suit-wood-v1.webp',heights:[[178,178,173,171],[168,168,171,165],[194,193,196,191]],dip:.96},
 'boy-bell-sleeve-suit:wood':{url:'/assets/room/avatars/redraw-boy-bell-sleeve-suit-wood-v1.webp',heights:[[180,172,175,175],[164,159,161,161],[193,185,190,193]],dip:.96},
 'girl-quilted-samue:wood':{url:'/assets/room/avatars/redraw-girl-quilted-samue-wood-v1.webp',heights:[[181,181,181,180],[174,173,171,171],[188,189,188,187]],dip:.96},
 'girl-apron-cook:wood':{url:'/assets/room/avatars/redraw-girl-apron-cook-wood-v1.webp',heights:[[169,171,171,168],[159,156,157,153],[188,185,185,185]],dip:.96},
 'boy-petal-bubble-suit:wood':{url:'/assets/room/avatars/redraw-boy-petal-bubble-suit-wood-v1.webp',heights:[[169,162,169,173],[162,159,159,160],[184,185,185,185]],dip:.96},
 'girl-festival-jester:wood':{url:'/assets/room/avatars/redraw-girl-festival-jester-wood-v1.webp',heights:[[177,178,178,179],[168,168,166,167],[194,193,195,194]],dip:.96},
 'boy-silk-waist-wrap:wood':{url:'/assets/room/avatars/redraw-boy-silk-waist-wrap-wood-v1.webp',heights:[[176,166,173,170],[159,161,157,155],[183,176,181,180]],dip:.96},
 'girl-silk-waist-wrap:wood':{url:'/assets/room/avatars/redraw-girl-silk-waist-wrap-wood-v1.webp',heights:[[185,185,185,186],[169,169,168,168],[199,197,198,197]],dip:.96},
 'boy-little-band-leader:wood':{url:'/assets/room/avatars/redraw-boy-little-band-leader-wood-v1.webp',heights:[[163,160,162,163],[161,157,156,158],[174,165,169,173]],dip:.96},
 'boy-festival-jester:wood':{url:'/assets/room/avatars/redraw-boy-festival-jester-wood-v1.webp',heights:[[154,150,149,150],[145,141,138,139],[168,164,165,164]],dip:.96},
 'girl-little-band-leader:wood':{url:'/assets/room/avatars/redraw-girl-little-band-leader-wood-v1.webp',heights:[[169,170,170,170],[157,160,159,159],[185,190,189,189]],dip:.96},
 'boy-wool-pinafore:wood':{url:'/assets/room/avatars/redraw-boy-wool-pinafore-wood-v1.webp',heights:[[174,174,174,176],[167,169,167,165],[190,186,188,191]],dip:.96},
 'girl-wool-pinafore:wood':{url:'/assets/room/avatars/redraw-girl-wool-pinafore-wood-v1.webp',heights:[[178,176,177,176],[162,162,162,162],[187,187,189,187]],dip:.96},
 'boy-cloud-duffel-set:wood':{url:'/assets/room/avatars/redraw-boy-cloud-duffel-set-wood-v1.webp',heights:[[171,169,169,172],[163,154,154,158],[181,169,173,180]],dip:.96},
 'girl-cloud-duffel-set:wood':{url:'/assets/room/avatars/redraw-girl-cloud-duffel-set-wood-v1.webp',heights:[[173,172,173,174],[161,160,164,161],[183,181,183,182]],dip:.96},
 'girl-silk-cocoon-coat:wood':{url:'/assets/room/avatars/redraw-girl-silk-cocoon-coat-wood-v1.webp',heights:[[170,170,171,175],[159,164,162,162],[176,181,180,180]],dip:.96},
 'boy-silk-cocoon-coat:wood':{url:'/assets/room/avatars/redraw-boy-silk-cocoon-coat-wood-v1.webp',heights:[[173,171,169,171],[163,162,161,163],[181,178,178,178]],dip:.96},
 'boy-acorn-dungaree:wood':{url:'/assets/room/avatars/redraw-boy-acorn-dungaree-wood-v1.webp',heights:[[178,170,174,173],[168,161,164,164],[185,176,185,187]],dip:.96},
 'girl-acorn-dungaree:wood':{url:'/assets/room/avatars/redraw-girl-acorn-dungaree-wood-v1.webp',heights:[[177,177,178,178],[168,169,166,169],[195,193,195,193]],dip:.96},
 'boy-tassel-trouser-set:wood':{url:'/assets/room/avatars/redraw-boy-tassel-trouser-set-wood-v1.webp',heights:[[173,170,173,172],[166,166,164,164],[191,188,190,190]],dip:.96},
 'girl-paper-fold-jacket:wood':{url:'/assets/room/avatars/redraw-girl-paper-fold-jacket-wood-v1.webp',heights:[[162,162,164,164],[157,159,157,158],[181,185,183,183]],dip:.96},
 'boy-paper-fold-jacket:wood':{url:'/assets/room/avatars/redraw-boy-paper-fold-jacket-wood-v1.webp',heights:[[180,176,178,180],[157,157,157,154],[196,191,193,197]],dip:.96},
 'girl-tassel-trouser-set:wood':{url:'/assets/room/avatars/redraw-girl-tassel-trouser-set-wood-v1.webp',heights:[[180,182,183,181],[169,168,164,166],[198,198,202,202]],dip:.96},
 'boy-cloud-mage:wood':{url:'/assets/room/avatars/redraw-boy-cloud-mage-wood-v1.webp',heights:[[180,175,179,179],[155,157,155,152],[185,181,180,183]],dip:.96},
 'girl-cloud-mage:wood':{url:'/assets/room/avatars/redraw-girl-cloud-mage-wood-v1.webp',heights:[[164,164,164,162],[151,147,154,147],[183,182,184,180]],dip:.96},
 'boy-cloud-mail-coat:wood':{url:'/assets/room/avatars/redraw-boy-cloud-mail-coat-wood-v1.webp',heights:[[149,150,152,152],[156,157,150,151],[174,169,168,168]],dip:.96},
 'girl-cloud-mail-coat:wood':{url:'/assets/room/avatars/redraw-girl-cloud-mail-coat-wood-v1.webp',heights:[[175,174,176,174],[180,174,176,179],[189,193,196,194]],dip:.96},
 'boy-pearl-tide-tunic:wood':{url:'/assets/room/avatars/redraw-boy-pearl-tide-tunic-wood-v1.webp',heights:[[172,170,172,173],[168,164,168,165],[190,187,191,190]],dip:.96},
 'girl-pearl-tide-tunic:wood':{url:'/assets/room/avatars/redraw-girl-pearl-tide-tunic-wood-v1.webp',heights:[[181,180,183,182],[164,161,163,160],[195,193,194,195]],dip:.96},
 'boy-ribbon-dance-suit:wood':{url:'/assets/room/avatars/redraw-boy-ribbon-dance-suit-wood-v1.webp',heights:[[171,171,169,172],[169,162,166,163],[190,185,188,190]],dip:.96},
 'girl-ribbon-dance-suit:wood':{url:'/assets/room/avatars/redraw-girl-ribbon-dance-suit-wood-v1.webp',heights:[[179,178,178,179],[166,159,161,162],[197,194,195,193]],dip:.96},
 'boy-tea-host-jacket:wood':{url:'/assets/room/avatars/redraw-boy-tea-host-jacket-wood-v1.webp',heights:[[181,173,181,179],[160,162,154,160],[190,186,190,190]],dip:.96},
 'girl-tea-host-jacket:wood':{url:'/assets/room/avatars/redraw-girl-tea-host-jacket-wood-v1.webp',heights:[[169,168,168,168],[158,156,158,158],[193,194,192,192]],dip:.96},
 'girl-petal-bubble-suit:wood':{url:'/assets/room/avatars/redraw-girl-petal-bubble-suit-wood-v1.webp',heights:[[177,178,179,178],[165,168,167,169],[187,191,190,190]],dip:.96},
 'boy-cloud-flight-suit:wood':{url:'/assets/room/avatars/redraw-boy-cloud-flight-suit-wood-v1.webp',heights:[[181,175,175,180],[168,164,164,163],[191,188,190,189]],dip:.96},
 'girl-cloud-flight-suit:wood':{url:'/assets/room/avatars/redraw-girl-cloud-flight-suit-wood-v1.webp',heights:[[174,177,176,175],[168,165,164,163],[196,193,190,193]],dip:.96},
 'boy-forest-explorer:wood':{url:'/assets/room/avatars/redraw-boy-forest-explorer-wood-v1.webp',heights:[[185,186,173,186],[159,154,149,159],[183,181,173,183]],dip:.96},
 'girl-forest-explorer:wood':{url:'/assets/room/avatars/redraw-girl-forest-explorer-wood-v1.webp',heights:[[147,147,147,147],[133,131,133,133],[148,148,149,148]],dip:.96},
 'boy-jade-swordsman:wood':{url:'/assets/room/avatars/redraw-boy-jade-swordsman-wood-v1.webp',heights:[[179,178,180,179],[164,161,166,166],[188,186,191,192]],dip:.96},
 'girl-jade-swordsman:wood':{url:'/assets/room/avatars/redraw-girl-jade-swordsman-wood-v1.webp',heights:[[186,181,181,182],[165,164,164,166],[193,188,190,188]],dip:.96},
 'boy-star-ranger:wood':{url:'/assets/room/avatars/redraw-boy-star-ranger-wood-v1.webp',heights:[[175,173,174,174],[157,155,157,156],[188,186,188,187]],dip:.96},
 'girl-star-ranger:wood':{url:'/assets/room/avatars/redraw-girl-star-ranger-wood-v1.webp',heights:[[185,184,184,184],[162,162,158,161],[193,192,192,192]],dip:.96},
 'boy-cloud-robes:wood':{url:'/assets/room/avatars/redraw-boy-cloud-robes-wood-v3.webp',heights:[[196,195,192,195],[168,162,164,164],[204,198,193,204]],dip:.96},
 'girl-cloud-robes:wood':{url:'/assets/room/avatars/redraw-girl-cloud-robes-wood-v1.webp',heights:[[161,157,160,159],[145,149,149,149],[166,166,168,166]],dip:.96},
 'girl-garden-overalls:wood':{url:'/assets/room/avatars/redraw-girl-garden-overalls-wood-v1.webp',heights:[[179,180,178,180],[171,168,168,169],[186,185,188,188]],dip:.96},
 'girl-sailor-suit:wood':{url:'/assets/room/avatars/redraw-girl-sailor-suit-wood-v1.webp',heights:[[184,186,185,186],[170,170,164,165],[186,188,190,190]],dip:.96},
 'girl-forest-explorer:cloud-folding-fan':{url:'/assets/room/avatars/redraw-girl-forest-fan-v1.webp',heights:[[183,183,183,183],[177,178,175,177],[184,185,185,184]],dip:.98},
 'girl-waterfall-jade-armor:jade-flute':{url:'/assets/room/avatars/redraw-girl-jade-flute-v1.webp',heights:[[168,170,171,171],[168,168,169,169],[171,169,171,171]],bodyAtlas:true},
};
const fourWayProfiles={
 'girl-phoenix-wood':{height:263,cellWidth:362,groundX:{
  front:[224,229,223],back:[178,163,166],left:[166,185,166],right:[135,114,129],
 }},
 'girl-phoenix-wood-halo':{height:266,cellWidth:362,groundX:{
  front:[210,211,208],back:[170,161,158],left:[171,183,174],right:[148,133,136],
 }},
 'girl-phoenix-wood-moon-tiara':{height:257,cellWidth:362,groundX:{
  front:[225,228,223],back:[178,162,168],left:[165,181,167],right:[135,113,130],
 }},
 'girl-phoenix-wood-star-cape':{height:269,cellWidth:362,groundX:{
  front:[229,232,223],back:[175,163,166],left:[165,181,169],right:[140,117,131],
 }},
 'girl-phoenix-wood-chelsea':{height:263,cellWidth:362,groundX:{
  front:[224,230,224],back:[180,165,169],left:[165,179,168],right:[136,114,131],
 }},
 'girl-jade-trident':{height:284,cellWidth:[362,342,382,362],groundX:{
  front:[168,175,175],back:[154,157,157],left:[211,216,218],right:[153,145,151],
 }},
 'phoenix-wood':{height:248,cellWidth:362,groundX:phoenixGroundX},
 'phoenix-wood-silk-bow':{height:248,cellWidth:362,groundX:phoenixGroundX},
 'phoenix-wood-circlet':{height:248,cellWidth:362,groundX:phoenixGroundX},
 'jade-wood-silk-bow':{height:248,cellWidth:362,groundX:phoenixGroundX},
 'phoenix-axe':{height:270,cellWidth:362,groundX:{
  front:[216,225,216],back:[172,156,172],left:[177,182,177],right:[151,130,151],
 }},
 'phoenix-wood-chelsea':{height:260,cellWidth:362,groundX:{
  front:[220,224,222],back:[172,163,164],left:[160,171,167],right:[140,112,119],
 }},
 'forest-fan':{height:343,cellWidth:362,groundX:{
  front:[198,202,201],back:[174,180,175],left:[177,178,181],right:[169,173,171],
 }},
 'phoenix-wood-star-cape':{height:221,cellWidth:362,groundX:{
  front:[221,229,225],back:[167,160,161],left:[170,179,174],right:[142,117,130],
 }},
 'jade-thrust':{height:287,cellWidth:[362,334,367,385],groundX:{
  front:[177,174,172],back:[139,139,138],left:[207,220,211],right:[153,128,151],
 }},
 'phoenix-wood-jade-halo':{height:258,cellWidth:362,groundX:{
  front:[215,220,218],back:[175,153,166],left:[162,174,172],right:[151,122,131],
 }},
 'jade-flute':{height:320,cellWidth:362,groundX:{
  front:[225,228,230],back:[184,186,185],left:[160,161,158],right:[141,144,143],
 }},
 'jade-flower-sword':{height:261,cellWidth:362,groundX:{
  front:[175,177,174],back:[162,158,162],left:[202,210,201],right:[148,144,148],
 }},
 'jade-star-sword-chop':{height:280,cellWidth:362,groundX:{
  front:[216,225,214],back:[155,190,157],left:[188,203,187],right:[138,121,138],
 }},
 'phoenix-moon-sword':{height:252,cellWidth:362,groundX:{
  front:[225,228,226],back:[173,159,175],left:[165,169,163],right:[135,125,132],
 }},
 'phoenix-lotus-wand':{height:251,cellWidth:362,groundX:{
  front:[221,218,221],back:[167,160,168],left:[170,168,169],right:[138,129,137],
 }},
 'phoenix-wood-moon-tiara':{height:260,cellWidth:362,groundX:{
  front:[221,222,223],back:[170,149,165],left:[170,179,170],right:[136,121,136],
 }},
};
const urls={
 'girl-jade-wood':'/assets/room/avatars/redraw-girl-jade-wood-v2.webp',
 'girl-phoenix-wood':'/assets/room/avatars/redraw-girl-phoenix-wood-v1.webp',
 'girl-phoenix-wood-halo':'/assets/room/avatars/redraw-girl-phoenix-wood-halo-v1.webp',
 'girl-phoenix-wood-moon-tiara':'/assets/room/avatars/redraw-girl-phoenix-wood-moon-tiara-v1.webp',
 'girl-phoenix-wood-star-cape':'/assets/room/avatars/redraw-girl-phoenix-wood-star-cape-v1.webp',
 'girl-phoenix-wood-chelsea':'/assets/room/avatars/redraw-girl-phoenix-wood-chelsea-v1.webp',
 'girl-jade-trident':'/assets/room/avatars/redraw-girl-jade-trident-v1.webp',
 'cloud-wood':'/assets/room/avatars/cloud-wood-poses-v1.webp',
 'phoenix-wood':'/assets/room/avatars/redraw-phoenix-wood-v1.webp',
 'phoenix-wood-silk-bow':'/assets/room/avatars/redraw-phoenix-wood-silk-bow-v1.webp',
 'phoenix-wood-circlet':'/assets/room/avatars/redraw-phoenix-wood-circlet-v1.webp',
 'jade-wood-silk-bow':'/assets/room/avatars/redraw-jade-wood-silk-bow-v1.webp',
 'phoenix-axe':'/assets/room/avatars/redraw-phoenix-axe-v1.webp',
 'phoenix-wood-chelsea':'/assets/room/avatars/redraw-phoenix-wood-chelsea-v1.webp',
 'forest-fan':'/assets/room/avatars/redraw-forest-fan-v1.webp',
 'phoenix-wood-star-cape':'/assets/room/avatars/redraw-phoenix-wood-star-cape-v1.webp',
 'jade-thrust':'/assets/room/avatars/redraw-jade-thrust-v1.webp',
 'phoenix-wood-jade-halo':'/assets/room/avatars/redraw-phoenix-wood-jade-halo-v1.webp',
 'jade-flute':'/assets/room/avatars/redraw-jade-flute-v1.webp',
 'jade-flower-sword':'/assets/room/avatars/redraw-jade-flower-sword-v1.webp',
 'jade-star-sword-chop':'/assets/room/avatars/redraw-jade-star-sword-chop-v1.webp',
 'phoenix-moon-sword':'/assets/room/avatars/redraw-phoenix-moon-sword-v1.webp',
 'phoenix-lotus-wand':'/assets/room/avatars/redraw-phoenix-lotus-wand-v1.webp',
 'phoenix-wood-moon-tiara':'/assets/room/avatars/redraw-phoenix-wood-moon-tiara-v1.webp',
};
// Crown landmarks measured in the packed 256px cells, by facing and key.
// Do not use the opaque bounds: a raised sword, halo or cape can sit higher
// than the wearer and must not determine the player's apparent height.
const crownRows={
 'girl-phoenix-wood':[[71,81,68],[74,80,70],[69,80,67],[72,80,67]],
 'girl-phoenix-wood-halo':[[69,71,65],[71,72,67],[71,69,66],[72,71,67]],
 'girl-phoenix-wood-moon-tiara':[[72,79,69],[74,79,70],[71,80,69],[73,80,69]],
 'girl-phoenix-wood-star-cape':[[70,81,64],[75,78,64],[71,81,64],[74,80,64]],
 'girl-phoenix-wood-chelsea':[[72,77,69],[73,77,72],[70,77,71],[72,77,71]],
 'girl-jade-trident':[[51,57,56],[36,32,40],[66,71,71],[58,65,64]],
 'phoenix-wood':[[80,91,79],[85,94,81],[81,95,78],[81,97,78]],
 'phoenix-wood-silk-bow':[[78,88,78],[83,92,79],[77,89,75],[76,88,72]],
 'phoenix-wood-circlet':[[78,90,72],[84,93,76],[79,91,74],[79,91,74]],
 'jade-wood-silk-bow':[[75,84,75],[81,88,76],[71,85,72],[75,86,70]],
 'phoenix-axe':[[72,84,66],[71,82,66],[69,81,63],[69,83,63]],
 'phoenix-wood-chelsea':[[70,81,69],[75,85,71],[73,82,68],[76,86,69]],
 'forest-fan':[[18,19,19],[20,19,20],[20,20,20],[19,19,19]],
 'phoenix-wood-star-cape':[[107,115,105],[112,118,110],[108,115,106],[109,120,107]],
 'jade-thrust':[[61,73,56],[45,41,39],[63,74,60],[71,85,67]],
 'phoenix-wood-jade-halo':[[74,76,69],[74,79,70],[74,78,69],[75,79,71]],
 'jade-flute':[[33,35,30],[32,34,29],[31,31,28],[32,33,29]],
 'jade-flower-sword':[[69,75,69],[63,64,62],[71,75,69],[79,76,75]],
 'jade-star-sword-chop':[[62,72,52],[60,74,54],[60,76,55],[62,74,55]],
 'phoenix-moon-sword':[[79,87,79],[82,86,78],[81,87,79],[79,87,75]],
 'phoenix-lotus-wand':[[81,86,80],[83,88,82],[82,88,82],[83,87,83]],
 'phoenix-wood-moon-tiara':[[70,91,65],[75,89,70],[75,89,68],[73,93,67]],
};
// Match the standing rig's crown-to-sole height, leaving a small intentional
// dip at impact. Correct source registration, not the camera or hitbox.
export function paintedPoseScale(key,column,frame){
 const profile=fourWayProfiles[key],crown=crownRows[key]?.[column]?.[frame];
 if(!profile||!Number.isFinite(crown))return 1;
 const cellWidth=Array.isArray(profile.cellWidth)?profile.cellWidth[column]:profile.cellWidth;
 const neutral=(256-crown)/256*cellWidth*.885/profile.height;
 const dip=frame===1&&!/trident|thrust|flute|fan|wand/.test(key)?.96:1;
 return Math.max(.88,Math.min(1.14,.875*dip/neutral));
}
function profile(loadout,weapon){
 const jade=loadout.bodyAtlas==='/assets/cultivation/waterward-armor-hero-storyboard-v2.png'||!loadout.bodyAtlas&&loadout.outfit==='waterfall-jade-armor';
 const wood=weapon==='practice'||weapon==='wooden-spirit-sword';
 const gender=loadout.heroGender==='girl'?'girl':'boy';
 // The standing rig already displays Cloud Robes when the boy's outfit slot is
 // empty. Match the visible outfit for attack art without modifying the slot.
 const outfit=loadout.outfit||(gender==='boy'?'cloud-robes':undefined);
 const registeredKey=gender+'-'+(jade?'waterfall-jade-armor':outfit)+':'+(wood?'wood':weapon);
 const exactProfile=registeredProfiles[registeredKey];
 const matchingHand=!loadout.handAsset||!!exactProfile?.handImage&&loadout.handAsset.id===weapon&&loadout.handAsset.image===exactProfile.handImage;
 if((!loadout.bodyAtlas||jade)&&matchingHand&&!loadout.head&&!loadout.back&&!loadout.shoes&&!loadout.aura&&exactProfile)return registeredKey;
 if((!loadout.bodyAtlas||jade)&&!loadout.handAsset&&(loadout.head||loadout.back||loadout.shoes||loadout.aura)){
  const worn=['head','back','shoes','aura'].filter(slot=>loadout[slot]);
  if(worn.length===1){
   const exact=registeredKey+':'+worn[0]+'='+loadout[worn[0]];
   if(Object.hasOwn(registeredProfiles,exact))return exact;
  }
 }
 if(wood&&loadout.heroGender!=='girl'&&Object.hasOwn(fittedWood,loadout.outfit)&&
 !loadout.bodyAtlas&&!loadout.handAsset&&!loadout.head&&!loadout.back&&!loadout.shoes&&!loadout.aura)return 'fitted-boy:'+loadout.outfit;
 if(loadout.heroGender==='girl'){
  if(loadout.handAsset)return null;
  if(wood&&jade&&!loadout.head&&!loadout.back&&!loadout.shoes&&!loadout.aura)return girlJadeWood;
  if(wood&&!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'){
   if([loadout.head,loadout.back,loadout.shoes,loadout.aura].filter(Boolean).length>1)return null;
   if(loadout.head)return loadout.head==='moon-tiara'?'girl-phoenix-wood-moon-tiara':null;
   if(loadout.back)return loadout.back==='star-cape'?'girl-phoenix-wood-star-cape':null;
   if(loadout.shoes)return loadout.shoes==='moon-chelsea-boots'?'girl-phoenix-wood-chelsea':null;
   if(!loadout.aura)return 'girl-phoenix-wood';
   if(loadout.aura==='jade-halo')return 'girl-phoenix-wood-halo';
  }
  if(jade&&weapon==='cloud-trident'&&!loadout.head&&!loadout.back&&!loadout.shoes&&!loadout.aura)return 'girl-jade-trident';
  return null;
 }
 if(loadout.handAsset){
  if(jade&&loadout.handAsset.id===weapon&&loadout.handAsset.image==='/assets/cultivation/realm-swords-worn-v2.png'&&!loadout.head&&!loadout.back&&!loadout.shoes&&!loadout.aura){
   if(weapon==='mist-flower-sword')return 'jade-flower-sword';
   if(weapon==='sky-seal-sword')return 'jade-star-sword-chop';
  }
  return null;
 }
 if(loadout.aura){
  if(wood&&!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'&&!loadout.head&&!loadout.shoes&&!loadout.back&&loadout.aura==='jade-halo')return 'phoenix-wood-jade-halo';
  return null;
 }
 if(loadout.back){
  if(wood&&!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'&&!loadout.head&&!loadout.shoes&&loadout.back==='star-cape')return 'phoenix-wood-star-cape';
  return null;
 }
 if(loadout.shoes){
  if(wood&&!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'&&!loadout.head&&loadout.shoes==='moon-chelsea-boots')return 'phoenix-wood-chelsea';
  return null;
 }
 if(wood&&jade&&loadout.head==='silk-bow')return 'jade-wood-silk-bow';
 if(wood&&!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'){
  if(!loadout.head)return 'phoenix-wood';
  if(loadout.head==='silk-bow')return 'phoenix-wood-silk-bow';
  if(loadout.head==='phoenix-circlet')return 'phoenix-wood-circlet';
  if(loadout.head==='moon-tiara')return 'phoenix-wood-moon-tiara';
 }
 if(loadout.head)return null;
 if(!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'){
  if(weapon==='moon-practice-sword')return 'phoenix-moon-sword';
  if(weapon==='lotus-wand')return 'phoenix-lotus-wand';
 }
 if(jade&&weapon==='jade-flute')return 'jade-flute';
 if(!loadout.bodyAtlas&&loadout.outfit==='phoenix-robes'&&weapon==='jade-training-axe')return 'phoenix-axe';
 if(!loadout.bodyAtlas&&loadout.outfit==='forest-explorer'&&weapon==='cloud-folding-fan')return 'forest-fan';
 if(jade&&weapon==='cloud-trident')return 'jade-thrust';
 if(!loadout.bodyAtlas&&loadout.outfit==='cloud-robes'&&wood)return 'cloud-wood';
 return null;
}
// Report the same exact-fit decision used by the renderer, without decoding
// images or counting the generic per-frame rig as dedicated artwork.
export function paintedGearDirections(loadout,weapon){
 const key=profile(loadout,weapon);
 return key ? (profiles[key] ? Object.keys(profiles[key].rows) : Object.keys(directionColumns)) : [];
}
export function warmPaintedGear(loadout,weapon){
 warmStarSwordSide(loadout,weapon);
 const key=profile(loadout,weapon);
 if(!key||images.has(key))return;
 const image=new Image();images.set(key,image);
 image.decoding='async';image.src=registeredProfiles[key]?.url||(key.startsWith('fitted-boy:')?fittedWood[key.slice(11)].url:urls[key]);
 void image.decode().catch(()=>{});
}
export function drawPaintedGear(ctx,point,size,loadout,weapon,attack,hurt,motion,moving){
 if(!(attack>0)||moving||hurt>1.6||motion?.airborne)return false;
 const key=profile(loadout,weapon), definition=profiles[key], row=definition?.rows[motion?.facing];
 const fitted=key?.startsWith('fitted-boy:')?fittedWood[key.slice(11)]:null;
 const column=Object.hasOwn(directionColumns,motion?.facing)?directionColumns[motion.facing]:undefined;
 const atlas=fourWayProfiles[key],fourWay=atlas?.groundX[motion?.facing];
 const dedicatedJade=key===girlJadeWood;
 const registered=registeredProfiles[key];
 if(!row&&!fourWay&&(!(fitted||dedicatedJade||registered)||column===undefined))return false;
 warmPaintedGear(loadout,weapon);
 const image=images.get(key);
 if(!image?.complete||!image.naturalWidth)return false;
 const p=1-attack/.7;
 if(!dedicatedJade&&!registered&&(p<.13||p>=.89))return false;
 const frame=p<.365?0:p<.64?1:2;
 if(dedicatedJade||registered){
  if(image.naturalWidth!==1024||image.naturalHeight!==768)return false;
  const heights=registered?.heights||girlJadeWoodHeights;
  const dip=dedicatedJade?.96:registered.dip??1;
  const scale=size*.875*(frame===1?dip:1)/heights[frame][column];
  // Ring and ripple art can extend below the planted soles.
  const ground=registered?.ground??250.5;
  ctx.drawImage(image,column*256,frame*256,256,256,point.x-128*scale,point.y-ground*scale,256*scale,256*scale);
 }else if(fitted){
  if(image.naturalWidth!==1024||image.naturalHeight!==768)return false;
  const scale=size*.885/fitted.height;
  ctx.drawImage(image,column*256,frame*256,256,256,point.x-128*scale,point.y-250.5*scale,256*scale,256*scale);
 }else if(fourWay){
  if(image.naturalWidth!==1024||image.naturalHeight!==768)return false;
  const scale=size*.885/atlas.height*paintedPoseScale(key,column,frame);
  const span=(Array.isArray(atlas.cellWidth)?atlas.cellWidth[column]:atlas.cellWidth)*scale;
  ctx.drawImage(image,column*256,frame*256,256,256,
   point.x-fourWay[frame]*scale,point.y-span,span,span);
 }else{
  const [cell,x,y,w,h]=row[frame],scale=size*.885/definition.height;
  ctx.drawImage(image,cell%3*224,Math.floor(cell/3)*208,Math.round(w/2),Math.round(h/2),
   point.x-x*scale,point.y-y*scale,w*scale,h*scale);
 }
 const data=ctx.canvas.dataset;
 data.equipmentAttackFrame=weapon+':'+motion.facing+':painted-'+frame;
 data.equipmentPaintedSet=key;
 data.bodyAtlasSprite=String(key.startsWith('jade-')||key==='girl-jade-trident'||dedicatedJade||!!registered?.bodyAtlas);data.rigHandAsset=weapon;data.rigReady='true';
 return true;
}
