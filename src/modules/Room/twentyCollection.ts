// Original silhouette expansion. Keep IDs stable for local save ownership.
import { FORTY_OUTFITS, FORTY_SHOES, FORTY_HEADS, FORTY_HANDS, FORTY_BACKS, FORTY_CHARMS, FORTY_ROOMS, FORTY_FURNITURE, FORTY_FLOOR, FORTY_HEAD_FITS } from "./fortyCollection";
const DESIGNS = {
  "head": [
    [
      "fox-ear-cap",
      "Fox Ear Cap",
      "a soft velvet cap with two rounded fox ears",
      1.7,
      0.9,
      0.12
    ],
    [
      "lotus-sunbonnet",
      "Lotus Bonnet",
      "a fabric sunbonnet with a scalloped petal brim and side bows",
      1.85,
      0.9,
      0.13
    ],
    [
      "crystal-comb",
      "Crystal Hair Comb",
      "a small asymmetrical jade crystal hair comb with five rounded points",
      1,
      0.55,
      0
    ],
    [
      "scholar-square-cap",
      "Scholar Cap",
      "a traditional small square scholar cap with a short hanging tassel",
      1.45,
      0.8,
      0.1
    ],
    [
      "winged-helmet",
      "Winged Helmet",
      "a friendly rounded bronze helmet with small feather-shaped side wings and an open face",
      1.8,
      1,
      0.2
    ],
    [
      "mushroom-beret",
      "Mushroom Beret",
      "a puffy mushroom-shaped beret with cream spots and a soft brim",
      1.8,
      0.85,
      0.12
    ],
    [
      "pearl-shell-crown",
      "Shell Crown",
      "an open pearl seashell crown with scalloped shell points",
      1.2,
      0.68,
      0
    ],
    [
      "cloud-earmuffs",
      "Cloud Earmuffs",
      "two fluffy cloud earmuffs joined by a curved cloth headband",
      1.85,
      1.1,
      0.38
    ],
    [
      "silk-turban",
      "Silk Turban",
      "a wrapped ivory silk turban with a braided knot and tiny jade brooch",
      1.65,
      0.9,
      0.13
    ],
    [
      "dragon-scale-crest",
      "Dragon Crest",
      "a small sculpted dragon crest with a curling dragon head and layered smooth scales",
      1.25,
      0.75,
      0
    ]
  ],
  "furniture": [
    [
      "writing-desk",
      "Scholar Desk",
      "a walnut writing desk with drawers, inkstone and brush holder"
    ],
    [
      "bamboo-armchair",
      "Bamboo Armchair",
      "a curved bamboo armchair with woven seat"
    ],
    [
      "moon-dresser",
      "Moon Dresser",
      "a low wooden dresser with round bronze mirror and three drawers"
    ],
    [
      "apothecary-cabinet",
      "Herb Cabinet",
      "a tall narrow apothecary cabinet with many small labeled-free drawers"
    ],
    [
      "lotus-bench",
      "Lotus Bench",
      "a long curved wooden bench with lotus carved ends"
    ],
    [
      "harp-stand",
      "Cloud Harp",
      "a floor-standing curved wooden harp with ivory strings"
    ],
    [
      "tea-trolley",
      "Tea Trolley",
      "a two-tier wooden tea trolley with small wheels, cups and a kettle"
    ],
    [
      "reading-easel",
      "Story Easel",
      "a freestanding wooden easel holding an open picture book with no text"
    ],
    [
      "bamboo-hammock",
      "Bamboo Hammock",
      "a small freestanding bamboo hammock frame with woven linen sling"
    ],
    [
      "moon-aquarium",
      "Moon Aquarium",
      "a low octagonal glass aquarium on a walnut stand with aquatic plants and tiny fish"
    ]
  ],
  "floor": [
    [
      "jade-chess",
      "Jade Chess Set",
      "a small wooden board with rounded jade game pieces"
    ],
    [
      "folded-quilt",
      "Folded Quilt",
      "a neat stack of folded embroidered quilts tied with a silk ribbon"
    ],
    [
      "bamboo-picnic",
      "Picnic Basket",
      "an open bamboo picnic basket with fruit and folded linen"
    ],
    [
      "lotus-sand-tray",
      "Sand Garden",
      "a low wooden tray with raked sand, smooth stones and a tiny rake"
    ],
    [
      "crane-mobile",
      "Crane Mobile",
      "a miniature floor stand with hanging origami cranes"
    ],
    [
      "scroll-bundle",
      "Scroll Bundle",
      "three rolled scrolls tied with a jade cord, resting on a small wooden cradle"
    ],
    [
      "ceramic-pitcher",
      "Water Pitcher",
      "a celadon ceramic pitcher and two little cups on a round tray"
    ],
    [
      "moon-music-box",
      "Moon Music Box",
      "a little open wooden music box with a carved crescent moon"
    ],
    [
      "bamboo-shoe-rack",
      "Shoe Rack",
      "a tiny two-tier bamboo shoe rack with neatly arranged slippers"
    ],
    [
      "pebble-tower",
      "Pebble Tower",
      "a balanced stack of smooth river stones in a shallow moss-lined dish"
    ]
  ],
  "back": [
    [
      "travel-umbrella",
      "Travel Umbrella",
      "a closed oil-paper umbrella tied diagonally with a cord"
    ],
    [
      "mountain-dulcimer",
      "Mountain Dulcimer",
      "a slim wooden rectangular stringed guqin instrument"
    ],
    [
      "lotus-parasol",
      "Lotus Parasol",
      "an open circular oil-paper parasol seen from behind with a lotus motif"
    ],
    [
      "crystal-geode-pack",
      "Crystal Pack",
      "a leather-framed open geode backpack with pale jade crystal clusters"
    ],
    [
      "moon-shield",
      "Moon Shield",
      "a round carved wooden shield with crescent inlay and leather straps"
    ],
    [
      "bamboo-fishing-pack",
      "Fishing Pack",
      "a small woven creel paired with a bamboo fishing rod rising on one side"
    ],
    [
      "butterfly-wing-frame",
      "Butterfly Wings",
      "a pair of delicate translucent silk butterfly wings stretched on bamboo ribs"
    ],
    [
      "twin-banner-pack",
      "Twin Banners",
      "two small triangular silk pennants mounted on a carved back frame"
    ],
    [
      "shell-satchel",
      "Shell Bag",
      "a large spiral shell shaped satchel with brass latch and leather straps"
    ],
    [
      "peacock-feather-fan",
      "Peacock Fan",
      "a broad five-feather peacock fan back ornament with a jade clasp"
    ]
  ],
  "hand": [
    [
      "cloud-brush",
      "Cloud Brush",
      "an oversized calligraphy brush, ivory bristles above jade shaft"
    ],
    [
      "moon-scepter",
      "Moon Wand",
      "a small crescent-tipped ceremonial scepter with pearl center"
    ],
    [
      "lotus-rattle",
      "Flower Rattle",
      "a round wooden pellet drum on a short handle"
    ],
    [
      "jade-flute",
      "Jade Flute",
      "a slender bamboo flute with finger holes and a short tassel"
    ],
    [
      "bamboo-training-mallet",
      "Toy Hammer",
      "a rounded padded wooden practice mallet"
    ],
    [
      "crystal-tuning-fork",
      "Music Fork",
      "a U-shaped jade tuning fork with a wrapped handle"
    ],
    [
      "pearl-hand-bell",
      "Pearl Hand Bell",
      "a small bronze hand bell on a straight carved handle"
    ],
    [
      "feather-whisk",
      "Feather Wand",
      "a ceremonial soft white yak-hair whisk on a carved wooden handle"
    ],
    [
      "cloud-pinwheel",
      "Cloud Pinwheel",
      "a folded silk pinwheel with four curved blades on a bamboo stick"
    ]
  ],
  "charms": [
    [
      "koi-spirit-orbit",
      "Koi Spirit Orbit",
      "two translucent jade koi swimming in a large open vertical oval, empty center"
    ],
    [
      "butterfly-waltz",
      "Butterfly Waltz",
      "six luminous silk butterflies arranged around a large empty vertical oval"
    ],
    [
      "crane-cloud-guard",
      "Crane Cloud Guard",
      "two graceful mist-white cranes forming an open winged arch, empty center"
    ],
    [
      "bamboo-grove-aura",
      "Bamboo Grove",
      "slender luminous bamboo stems framing an empty vertical center"
    ],
    [
      "crystal-lotus-pedestal",
      "Crystal Lotus Steps",
      "a low floating faceted crystal lotus platform, perspective elliptical top"
    ],
    [
      "moon-bridge-aura",
      "Moon Bridge",
      "a luminous small arched crescent bridge with cloud curls, a foot-level pedestal"
    ],
    [
      "water-ripple-steps",
      "Water Ripple Steps",
      "concentric transparent aqua water ripples with small lotus buds, elliptical ground plane"
    ],
    [
      "pearl-constellation",
      "Pearl Constellation",
      "an airy open crown-like constellation of pearls and thin gold threads, hollow center"
    ]
  ],
  "outfits": [
    [
      "apron-cook",
      "Little Cook",
      "a short cook's double-breasted jacket and a full waist apron over trousers"
    ],
    [
      "sailor-suit",
      "Lake Sailor",
      "a sailor shirt with wide square collar, neckerchief and knee-length shorts"
    ],
    [
      "storybook-pajamas",
      "Dream Keeper",
      "a button-front pajama shirt and loose pajama trousers with tiny moon stitching"
    ],
    [
      "festival-hanfu",
      "Festival Dancer",
      "a short ruqun-style silk top and pleated knee-length skirt over leggings"
    ],
    [
      "riding-jacket",
      "Pony Rider",
      "a fitted riding jacket with split back tails, waistcoat and jodhpur trousers"
    ],
    [
      "workshop-smock",
      "Little Maker",
      "a sleeveless leather craftsman's apron over a linen shirt and cuffed trousers"
    ],
    [
      "cloud-raincoat",
      "Rain Explorer",
      "a hood-down waterproof raincoat with a broad capelet yoke and button front"
    ],
    [
      "nomad-vest",
      "Desert Traveler",
      "a long sleeveless embroidered vest over striped loose shirt and harem trousers"
    ],
    [
      "kungfu-jumpsuit",
      "Cloud Acrobat",
      "a one-piece short-sleeved cloth jumpsuit with wide sash and gathered ankles"
    ],
    [
      "festival-drummer",
      "Festival Drummer",
      "a sleeveless padded vest with broad shoulder tabs, diagonal sash and cropped trousers"
    ]
  ],
  "shoes": [
    [
      "buckle-maryjanes",
      "Buckle Shoes",
      "rounded Mary Jane shoes with a single wide buckle strap and cream socks"
    ],
    [
      "woven-espadrilles",
      "Woven Shoes",
      "rope-soled espadrilles with braided linen uppers"
    ],
    [
      "ankle-gaiters",
      "Trail Gaiters",
      "short hiking shoes under separate crisscross cloth ankle gaiters"
    ],
    [
      "pom-pom-slippers",
      "Pom Pom Shoes",
      "soft closed slippers with large wool pom-poms on the toes"
    ],
    [
      "split-toe-tabi",
      "Split Toe Shoes",
      "traditional split-toe cloth tabi footwear with flat soles"
    ],
    [
      "bamboo-straw-shoes",
      "Straw Shoes",
      "woven straw sandals with tied rope uppers and white socks"
    ],
    [
      "little-loafers",
      "Little Loafers",
      "low-cut leather penny loafers with raised moc toes and cream socks"
    ],
    [
      "shell-toe-shoes",
      "Shell Shoes",
      "rounded shoes with overlapping scalloped shell toe caps and pearl straps"
    ],
    [
      "lace-up-high-tops",
      "High Top Shoes",
      "tall canvas high-top shoes with long lace rows and soft flat soles"
    ],
    [
      "toggle-felt-boots",
      "Felt Toggle Boots",
      "short thick felt boots with a large side toggle and folded cuffs"
    ]
  ],
  "rooms": [
    [
      "crystal-grotto",
      "Crystal Room",
      "a warm crystal grotto room with faceted stone pillars and glowing crystal cave scenery"
    ],
    [
      "desert-caravan",
      "Desert House",
      "a silk-lined desert pavilion with carved sandstone columns, dunes and distant oasis"
    ],
    [
      "floating-library",
      "Sky Library",
      "an empty scholar's hall with tall carved architraves, hanging scroll valances and floating islands outside"
    ],
    [
      "coral-palace",
      "Coral Palace",
      "a dry coral-and-pearl palace room, sculpted coral columns and underwater reef visible through magical clear window"
    ],
    [
      "sunflower-greenhouse",
      "Sunflower House",
      "a sunlit timber greenhouse room with overhead glass ribs and a sunflower garden outside"
    ],
    [
      "rain-teahouse",
      "Rainy Teahouse",
      "a dark cedar teahouse with ceramic tile lower walls and rain over a river village outside"
    ],
    [
      "cloud-airship",
      "Cloud Airship",
      "a fantasy airship cabin with curved wooden ribs, brass trim and a sea of clouds outside"
    ],
    [
      "autumn-orchard",
      "Orchard Lodge",
      "a warm clay-and-timber orchard lodge with sculpted fruit motifs and golden pear orchards outside"
    ],
    [
      "aurora-sanctum",
      "Aurora Hall",
      "an ivory stone observatory room with curved ice-blue arches and aurora-lit snowy peaks outside"
    ]
  ]
};
const accessory = (id: string) => `/assets/room/accessories/${id}-v1.png`;
const CHILD_DESCRIPTIONS: Record<string, string[]> = {"outfits":["Cook a warm meal for your friends.","Sail across a quiet lake.","Soft pajamas for sweet dreams.","Twirl and dance at the festival.","Ride along a sunny trail.","Make something with your own hands.","Stay dry on a rainy adventure.","Explore the warm desert sands.","Jump and tumble above the clouds.","Play a happy festival beat."],"shoes":["Little buckles keep these shoes snug.","Light woven shoes for sunny days.","Wrap your ankles for a mountain walk.","Soft pom-poms bounce on your toes.","Soft cloth shoes with split toes.","Woven straw shoes for garden paths.","Slip on these smart little shoes.","Pearl straps and shell-shaped toes.","Tie your laces and start exploring.","Warm felt boots with wooden toggles."],"head":["Two fox ears peek above your hair.","A petal brim for sunny days.","A little crystal comb for your hair.","A neat cap for a young scholar.","Soft wings on a brave little helmet.","A puffy mushroom cap for forest walks.","A pearl crown from the sea.","Fluffy clouds keep your ears warm.","Soft silk wraps around your head.","A little dragon guards your dreams."],"hand":["Paint clouds with a magic brush.","Carry a little moon on your quest.","Shake the drum and hear it play.","Play a song for your spirit friend.","A soft mallet for pretend practice.","Make a clear, gentle crystal sound.","Ring a little bell for your friends.","Sweep a soft breeze through the air.","Let the wind spin your pinwheel."],"back":["Carry an umbrella for a rainy day.","Bring music on your mountain trip.","A lotus parasol shades your path.","Carry a glowing crystal on your back.","A wooden shield for pretend adventures.","Bring a basket and a fishing rod.","Silk butterfly wings spread behind you.","Two little flags follow your steps.","A spiral shell holds your treasures.","Bright feathers fan out behind you."],"charms":["Two spirit fish swim around you.","Bright butterflies dance beside you.","Two cloud cranes watch over you.","A little bamboo grove follows you.","Step onto a glowing crystal lotus.","A little moon bridge rests underfoot.","Gentle ripples follow your feet.","Little pearls shine above your head."]};
// Keep detailed visual briefs out of the child-facing shop.
for (const [category, descriptions] of Object.entries(CHILD_DESCRIPTIONS)) {
  const rows = DESIGNS[category as keyof typeof DESIGNS];
  rows.forEach((row, index) => { row[2] = descriptions[index]; });
}
export const TWENTY_OUTFITS = [...FORTY_OUTFITS, ...DESIGNS.outfits.map(([id,name,description]) => ({id,name,description}))];
export const TWENTY_SHOES = [...FORTY_SHOES, ...DESIGNS.shoes.map(([id,name,description]) => ({id,name,description,cost:2}))];
export const TWENTY_HEADS = [...FORTY_HEADS, ...DESIGNS.head.map(row => ({id:String(row[0]),name:String(row[1]),description:String(row[2]),cost:2}))];
export const TWENTY_HEAD_FITS = {...FORTY_HEAD_FITS, ...Object.fromEntries(DESIGNS.head.map(row => [String(row[0]),{scale:Number(row[3]),maxHeight:Number(row[4]),drop:Number(row[5])}]))};
export const TWENTY_HANDS = [...FORTY_HANDS, ...DESIGNS.hand.map(([id,name,description]) => ({id,name,description,image:accessory(id),cost:2,grip:[.5,.76] as [number,number],height:id === "jade-flute" ? 135 : id === "cloud-brush" ? 160 : 125,angle:-.12}))];
export const TWENTY_BACKS = [...FORTY_BACKS, ...DESIGNS.back.map(([id,name,description]) => ({id,name,description,image:accessory(id),cost:3,slot:"back" as const}))];
export const TWENTY_CHARMS = [...FORTY_CHARMS, ...DESIGNS.charms.map(([id,name,description]) => ({id,name,description,image:accessory(id),cost:2,slot:"aura" as const}))];
export const TWENTY_ROOMS = [...FORTY_ROOMS, ...DESIGNS.rooms.map(([id,name]) => ({id,name,cost:5,image:`/assets/room/backgrounds/${id}-room-v1.png`,shell:`/assets/room/backgrounds/${id}-room-v1.png`,distance:`/assets/room/backgrounds/${id}-distance-v1.png`,windowPath:"M442 153H1228V494H442Z"}))];
export const TWENTY_FURNITURE = [...FORTY_FURNITURE, ...DESIGNS.furniture.map(([id,name]) => ({id,name,cost:3,image:`/assets/room/decorations/${id}-v1.png`,kind:"furniture" as const,size:"large" as const}))];
export const TWENTY_FLOOR = [...FORTY_FLOOR, ...DESIGNS.floor.map(([id,name]) => ({id,name,cost:1,image:`/assets/room/decorations/${id}-v1.png`,kind:"toy" as const,size:"small" as const}))];
export const TWENTY_DECORATIONS = [...TWENTY_FURNITURE,...TWENTY_FLOOR];
