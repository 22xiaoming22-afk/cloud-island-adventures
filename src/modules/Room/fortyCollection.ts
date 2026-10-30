// Forty-style expansion: independent designs, stable IDs, local artwork.
const DESIGNS = {
  "outfits": [
    {
      "id": "cloud-mail-coat",
      "name": "Cloud Mail",
      "brief": "a knee-length split lamellar coat with quilted underlayer and square shoulder guards",
      "description": "Soft armor for a brave helper."
    },
    {
      "id": "pearl-tide-tunic",
      "name": "Tide Keeper",
      "brief": "a sleeveless scalloped tunic over puff sleeves and layered wave-shaped shorts",
      "description": "Follow the gentle ocean waves."
    },
    {
      "id": "ribbon-dance-suit",
      "name": "Ribbon Dancer",
      "brief": "a fitted dance bodice with crossed ribbon straps and flowing side panels over leggings",
      "description": "Dance across the clouds."
    },
    {
      "id": "little-beekeeper",
      "name": "Honey Keeper",
      "brief": "a quilted protective tunic with mesh shoulder bib and tied waist pockets, no hood",
      "description": "Help the busy honey bees."
    },
    {
      "id": "tea-host-jacket",
      "name": "Tea Host",
      "brief": "a narrow long tea-server jacket with asymmetrical folded front and straight trousers",
      "description": "Pour warm tea for friends."
    },
    {
      "id": "petal-bubble-suit",
      "name": "Petal Sprite",
      "brief": "a petal-shaped bubble romper with round short sleeves and leaf belt",
      "description": "Hop through a flower garden."
    },
    {
      "id": "cloud-flight-suit",
      "name": "Sky Pilot",
      "brief": "a zip-front flight suit with wide padded chest harness and cargo pockets",
      "description": "Explore the sky with friends."
    },
    {
      "id": "festival-jester",
      "name": "Jolly Jester",
      "brief": "a diamond-panel jester tunic with pointed split hem and soft ruff, no hat",
      "description": "Make your friends smile."
    },
    {
      "id": "silk-waist-wrap",
      "name": "River Weaver",
      "brief": "a sleeveless wrapped linen top with wide draped waist cloth and narrow trousers",
      "description": "Weave a story by the river."
    },
    {
      "id": "little-band-leader",
      "name": "Band Leader",
      "brief": "a short bandleader coat with braided chest loops, shoulder cords and fitted trousers",
      "description": "Lead a happy parade."
    },
    {
      "id": "wool-pinafore",
      "name": "Meadow Keeper",
      "brief": "a wool pinafore dress over a puff-sleeve blouse and leggings",
      "description": "Care for the sunny meadow."
    },
    {
      "id": "cloud-duffel-set",
      "name": "Cloud Camper",
      "brief": "a cropped duffel jacket with large toggles over bib-front trousers",
      "description": "Set up a cozy camp."
    },
    {
      "id": "sleeve-scarf-set",
      "name": "Breeze Runner",
      "brief": "a fitted short tunic with long detached sleeve scarves and tapered pants",
      "description": "Run with the gentle breeze."
    },
    {
      "id": "silk-cocoon-coat",
      "name": "Cocoon Keeper",
      "brief": "a sculptural rounded cocoon coat with broad overlapping panels and hidden buttons",
      "description": "Wrap up for a quiet walk."
    },
    {
      "id": "quilted-samue",
      "name": "Garden Monk",
      "brief": "a short side-tied work kimono with elbow-length sleeves and apron-front pants",
      "description": "Find a peaceful garden path."
    },
    {
      "id": "tassel-trouser-set",
      "name": "Trail Messenger",
      "brief": "a cropped shoulder capelet over a fitted shirt and tasseled wide trousers",
      "description": "Bring a message to your friends."
    },
    {
      "id": "acorn-dungaree",
      "name": "Acorn Collector",
      "brief": "a corduroy shortall with large acorn-shaped front pouch over a knit shirt",
      "description": "Gather tiny forest treasures."
    },
    {
      "id": "paper-fold-jacket",
      "name": "Paper Artist",
      "brief": "an angular origami-fold jacket with layered triangular hem and straight pants",
      "description": "Fold a new paper friend."
    },
    {
      "id": "cloud-suspender-set",
      "name": "Little Conductor",
      "brief": "high-waisted striped trousers with suspenders over a round-collar shirt and bow tie",
      "description": "Guide your friends on a trip."
    },
    {
      "id": "bell-sleeve-suit",
      "name": "Moon Performer",
      "brief": "a fitted waist-length jacket with huge split bell sleeves and balloon trousers",
      "description": "Put on a magical show."
    }
  ],
  "head": [
    {
      "id": "lotus-hairpins",
      "name": "Lotus Hairpins",
      "brief": "a matched pair of long lotus hairpins joined by a small silk cord",
      "description": "Little lotus pins hold your hair."
    },
    {
      "id": "acorn-helmet",
      "name": "Acorn Helmet",
      "brief": "a rounded acorn cup helmet with tiny oak leaves at the crown",
      "description": "A forest cap for tiny adventures."
    },
    {
      "id": "scroll-hair-crown",
      "name": "Scroll Crown",
      "brief": "three rolled ivory scrolls fanning from a curved bronze hair band",
      "description": "Carry stories above your smile."
    },
    {
      "id": "tea-leaf-fascinator",
      "name": "Tea Leaf Clip",
      "brief": "an asymmetrical folded tea-leaf hair clip with a small pearl",
      "description": "A little leaf rests in your hair."
    },
    {
      "id": "silk-sleep-mask",
      "name": "Dream Mask",
      "brief": "a padded crescent sleep mask worn pushed up on top of the head",
      "description": "Ready for sweet dreams."
    },
    {
      "id": "goggle-headband",
      "name": "Sky Goggles",
      "brief": "two round brass aviator goggles with clear lenses resting above the forehead",
      "description": "Get ready for a sky trip."
    },
    {
      "id": "crane-wing-hairclip",
      "name": "Crane Clip",
      "brief": "a small sculpted ivory crane with outspread wings as a hair barrette",
      "description": "A little crane guards your hair."
    },
    {
      "id": "lantern-head-knot",
      "name": "Lantern Knot",
      "brief": "a high silk topknot ornament with two tiny hanging lanterns",
      "description": "Two little lanterns shine for you."
    },
    {
      "id": "bamboo-crown-fence",
      "name": "Bamboo Crown",
      "brief": "a low crown made of alternating short bamboo tubes and woven cord",
      "description": "A crown from the bamboo grove."
    },
    {
      "id": "star-sail-cap",
      "name": "Star Sail Cap",
      "brief": "a folded cloth boat-shaped cap with two rising points",
      "description": "Sail into a story."
    },
    {
      "id": "lotus-shower-cap",
      "name": "Petal Shower Cap",
      "brief": "a gathered round shower bonnet with a scalloped fabric edge",
      "description": "Keep your hair cozy and dry."
    },
    {
      "id": "cloud-chef-toque",
      "name": "Cloud Chef Hat",
      "brief": "a tall pleated chef toque with a wide fitted band",
      "description": "Cook a feast for your friends."
    },
    {
      "id": "tiny-top-hat",
      "name": "Magic Top Hat",
      "brief": "a small tall cylindrical velvet top hat with a curved brim and silk band",
      "description": "A hat for a little magic."
    },
    {
      "id": "garden-visored-cap",
      "name": "Garden Visor",
      "brief": "an open-top woven visor with a broad curved brim",
      "description": "Shade your eyes in the garden."
    },
    {
      "id": "snow-fur-ushanka",
      "name": "Snow Ear Hat",
      "brief": "a round fur hat with two broad tied-up earflaps",
      "description": "Stay warm on snowy paths."
    },
    {
      "id": "shell-sailor-cap",
      "name": "Sailor Cap",
      "brief": "a flat round sailor cap with an upturned band and two short ribbons",
      "description": "A sailor is ready to explore."
    },
    {
      "id": "feather-quill-crown",
      "name": "Feather Crown",
      "brief": "five carved ivory quills standing at different heights on a thin circlet",
      "description": "Wear a crown of stories."
    },
    {
      "id": "moon-hair-rolls",
      "name": "Moon Hair Rolls",
      "brief": "two small silk-covered side rolls joined by a fine pearl strand",
      "description": "Soft moon rolls frame your hair."
    },
    {
      "id": "plum-blossom-cloche",
      "name": "Blossom Cloche",
      "brief": "a bell-shaped felt cloche with a narrow curved brim and side blossom",
      "description": "A soft hat for spring walks."
    },
    {
      "id": "woven-melon-cap",
      "name": "Melon Cap",
      "brief": "a close-fitting six-panel cloth skullcap with raised braided seams",
      "description": "A snug cap for every quest."
    }
  ],
  "hand": [
    {
      "id": "jade-training-axe",
      "name": "Jade Axe",
      "brief": "a blunt crescent wooden practice axe with padded jade-colored edge",
      "description": "A soft toy axe for pretend quests."
    },
    {
      "id": "cloud-trident",
      "name": "Cloud Trident",
      "brief": "a three-pronged rounded ceremonial trident with cloud curls",
      "description": "Carry the power of three clouds."
    },
    {
      "id": "lotus-ladle",
      "name": "Flower Spoon",
      "brief": "a deep lotus-shaped wooden ladle on a straight carved handle",
      "description": "Share a warm bowl with a friend."
    },
    {
      "id": "moon-magnifier",
      "name": "Moon Glass",
      "brief": "a large round brass magnifying glass with clear glass and wrapped grip",
      "description": "Look closely at tiny treasures."
    },
    {
      "id": "bamboo-butterfly-net",
      "name": "Butterfly Net",
      "brief": "a small oval butterfly net on a bamboo handle with delicate mesh",
      "description": "Watch butterflies with care."
    },
    {
      "id": "crane-signal-baton",
      "name": "Crane Baton",
      "brief": "a short conductor baton topped by a small ivory crane",
      "description": "Lead a gentle bird song."
    },
    {
      "id": "cloud-wood-paddle",
      "name": "Cloud Paddle",
      "brief": "a broad leaf-shaped wooden paddle with rounded edges",
      "description": "Paddle along a quiet river."
    },
    {
      "id": "star-key-scepter",
      "name": "Star Key",
      "brief": "an oversized antique key with a star-shaped bow and blunt teeth",
      "description": "Open a door to adventure."
    },
    {
      "id": "lotus-sun-disc",
      "name": "Flower Disc",
      "brief": "a flat circular ceremonial sun disc on a short straight handle",
      "description": "Hold a little golden sunshine."
    },
    {
      "id": "dragon-hand-drum",
      "name": "Dragon Drum",
      "brief": "a shallow double-sided framed drum on a stick with rounded dragon ears",
      "description": "Tap a beat for your friends."
    },
    {
      "id": "moon-telescope",
      "name": "Moon Telescope",
      "brief": "a short straight telescoping brass spyglass with a wrapped lower grip",
      "description": "Look for stars far away."
    },
    {
      "id": "bamboo-rain-stick",
      "name": "Rain Stick",
      "brief": "a hollow bamboo rain stick with carved rings and sealed rounded ends",
      "description": "Hear a soft rainy sound."
    },
    {
      "id": "cloud-scoop",
      "name": "Cloud Scoop",
      "brief": "a curved shell scoop on a short wooden handle",
      "description": "Scoop up pretend cloud dust."
    },
    {
      "id": "jade-compass-staff",
      "name": "Map Staff",
      "brief": "a round gimbal compass mounted atop a short staff",
      "description": "Find your way to a friend."
    },
    {
      "id": "lotus-hand-mirror",
      "name": "Flower Mirror",
      "brief": "a petal-edged hand mirror with a carved straight handle",
      "description": "See your happy hero smile."
    },
    {
      "id": "ribbon-gym-baton",
      "name": "Ribbon Baton",
      "brief": "a short wand with one flowing silk ribbon looping beside it",
      "description": "Draw a ribbon in the air."
    },
    {
      "id": "moon-tambourine",
      "name": "Moon Drum",
      "brief": "a crescent tambourine on a straight wooden handle with small brass jingles",
      "description": "Shake a happy moon song."
    },
    {
      "id": "cloud-rake",
      "name": "Garden Rake",
      "brief": "a miniature three-toothed rounded bamboo garden rake",
      "description": "Help make a peaceful garden."
    },
    {
      "id": "silk-lantern-pole",
      "name": "Festival Flag",
      "brief": "a short bamboo pole with a small square embroidered silk flag",
      "description": "Wave hello to your friends."
    },
    {
      "id": "pearl-maraca",
      "name": "Shell Shaker",
      "brief": "a bulbous gourd maraca with mother-of-pearl inlay and straight grip",
      "description": "Shake a gentle rhythm."
    }
  ],
  "back": [
    {
      "id": "woven-bedroll",
      "name": "Camp Bedroll",
      "brief": "a rolled quilt strapped horizontally to a small wooden carrying frame",
      "description": "Bring a cozy camp bed."
    },
    {
      "id": "cloud-sundial-pack",
      "name": "Sun Dial Pack",
      "brief": "a circular brass sundial attached to a leather backpack harness",
      "description": "Follow the friendly sunshine."
    },
    {
      "id": "bamboo-panpipes",
      "name": "Panpipe Pack",
      "brief": "a descending row of bamboo panpipes tied onto a compact wooden backboard",
      "description": "Carry a mountain melody."
    },
    {
      "id": "paper-windmill-pack",
      "name": "Windmill Pack",
      "brief": "a four-bladed paper windmill attached to a slim back-mounted pole",
      "description": "Let a paper windmill follow you."
    },
    {
      "id": "lotus-leaf-shelter",
      "name": "Lotus Leaf Shelter",
      "brief": "a huge single cupped lotus leaf attached to a curved shoulder frame",
      "description": "Rest beneath a giant leaf."
    },
    {
      "id": "jade-abacus-pack",
      "name": "Abacus Pack",
      "brief": "a rectangular bamboo abacus held in a leather back frame",
      "description": "Count your little treasures."
    },
    {
      "id": "cloud-bell-frame",
      "name": "Bell Frame",
      "brief": "an arched shoulder frame holding three small hanging bronze bells",
      "description": "Carry three gentle bells."
    },
    {
      "id": "acorn-house-pack",
      "name": "Acorn House Pack",
      "brief": "a tiny acorn-shaped wooden house backpack with a round door",
      "description": "Take a tiny home with you."
    },
    {
      "id": "silk-fan-tail",
      "name": "Ribbon Tail",
      "brief": "a peacock-like spread of five long folded silk ribbon loops",
      "description": "Silk loops flutter behind you."
    },
    {
      "id": "mountain-map-case",
      "name": "Map Case",
      "brief": "a long rectangular leather map case with a circular compass pouch",
      "description": "Keep your adventure maps safe."
    },
    {
      "id": "cloud-turtle-shell",
      "name": "Turtle Shell Pack",
      "brief": "a domed segmented jade turtle shell with soft cloth straps",
      "description": "A sturdy shell for your journey."
    },
    {
      "id": "star-astrolabe",
      "name": "Star Wheel",
      "brief": "an ornate spherical armillary astrolabe on a small bronze back harness",
      "description": "Carry a little model of the stars."
    },
    {
      "id": "bamboo-ladder-pack",
      "name": "Trail Ladder",
      "brief": "a short folding rope-and-bamboo ladder rolled onto a shoulder rack",
      "description": "Help friends reach high places."
    },
    {
      "id": "tea-travel-box",
      "name": "Tea Travel Box",
      "brief": "a stacked three-tier tea chest strapped to a wooden carrying frame",
      "description": "Bring tea for everyone."
    },
    {
      "id": "cloud-feather-mantle",
      "name": "Feather Mantle",
      "brief": "a short overlapping feather shoulder mantle with scalloped lower outline",
      "description": "Soft feathers warm your shoulders."
    },
    {
      "id": "lotus-net-shawl",
      "name": "Lotus Net Shawl",
      "brief": "an open knotted silk shawl with large diamond lattice and tassel corners",
      "description": "A light woven shawl follows you."
    },
    {
      "id": "moon-chain-drape",
      "name": "Moon Chain Drape",
      "brief": "three nested crescent chains suspended from shoulder clasps with tiny moon charms",
      "description": "Little moons hang behind you."
    },
    {
      "id": "folding-kite-pack",
      "name": "Star Kite Pack",
      "brief": "a five-point bamboo-and-silk star kite with short paired tails",
      "description": "Take your star kite outside."
    },
    {
      "id": "cloud-hourglass-pack",
      "name": "Hourglass Pack",
      "brief": "a large wooden-framed hourglass secured by a leather back harness",
      "description": "Carry a little moment of magic."
    },
    {
      "id": "garden-seed-pack",
      "name": "Seed Pack",
      "brief": "a fan-shaped rack of five small woven seed pouches with leaf labels",
      "description": "Bring seeds to a new garden."
    }
  ],
  "charms": [
    {
      "id": "dragon-cloud-arch",
      "name": "Dragon Cloud Arch",
      "brief": "a friendly translucent cloud dragon curling into a large open vertical arch",
      "description": "A cloud dragon watches over you."
    },
    {
      "id": "floating-book-orbit",
      "name": "Story Orbit",
      "brief": "three small glowing open books orbiting a large empty center",
      "description": "Your favorite stories float nearby."
    },
    {
      "id": "jellyfish-halo",
      "name": "Jellyfish Halo",
      "brief": "a transparent luminous jellyfish canopy with short pearl tendrils above an empty center",
      "description": "A sea light floats above you."
    },
    {
      "id": "rainbow-shell-gate",
      "name": "Shell Gate",
      "brief": "an open scalloped shell arch formed from luminous pearl fragments",
      "description": "Step through a pearly dream."
    },
    {
      "id": "firefly-lantern-orbit",
      "name": "Lantern Orbit",
      "brief": "four tiny glowing lanterns suspended around a wide empty oval",
      "description": "Little lanterns follow your steps."
    },
    {
      "id": "peach-blossom-throne",
      "name": "Blossom Steps",
      "brief": "a low foot-level open peach blossom pedestal with five broad petals",
      "description": "Stand on a gentle blossom."
    },
    {
      "id": "cloud-stair-steps",
      "name": "Cloud Stairs",
      "brief": "three low tiny floating cloud steps arranged as a foot-level platform",
      "description": "Walk on little cloud steps."
    },
    {
      "id": "moon-sail-boat",
      "name": "Moon Boat",
      "brief": "a small crescent-shaped floating boat base with no mast, broad open foot platform",
      "description": "Ride a little moon boat."
    },
    {
      "id": "star-sand-swirl",
      "name": "Star Sand",
      "brief": "a flat elliptical spiral of tiny glowing sand grains and star fragments",
      "description": "Star sand swirls below your feet."
    },
    {
      "id": "bubble-spirit-orbit",
      "name": "Bubble Friends",
      "brief": "six translucent bubbles around a wide empty vertical center with tiny glints",
      "description": "Happy bubbles float beside you."
    },
    {
      "id": "lotus-petal-rain",
      "name": "Petal Shower",
      "brief": "loose luminous lotus petals cascading at both sides of an empty center",
      "description": "Soft petals dance around you."
    },
    {
      "id": "jade-rune-tiles",
      "name": "Jade Tile Steps",
      "brief": "four floating smooth jade stepping stones in a shallow ellipse with gold edges",
      "description": "Step onto floating jade stones."
    },
    {
      "id": "cloud-whale-guard",
      "name": "Cloud Whale",
      "brief": "two tiny translucent cloud whales circling a broad empty center",
      "description": "Two cloud whales swim nearby."
    },
    {
      "id": "sunflower-halo",
      "name": "Sunflower Halo",
      "brief": "an open ring of small glowing sunflower petals and golden seeds",
      "description": "A sunny flower light above you."
    },
    {
      "id": "crystal-snow-canopy",
      "name": "Snow Canopy",
      "brief": "a wide delicate six-branched crystal snowflake halo viewed as shallow ellipse",
      "description": "A snow crystal shines above you."
    },
    {
      "id": "ribbon-mobius-aura",
      "name": "Silk Loop",
      "brief": "a single iridescent silk ribbon forming a large open twisting oval",
      "description": "A soft silk loop follows you."
    },
    {
      "id": "gold-gear-orbit",
      "name": "Clockwork Stars",
      "brief": "three airy brass cogwheels and tiny star sparks around an empty center",
      "description": "Little clockwork stars turn nearby."
    },
    {
      "id": "cloud-rabbit-guard",
      "name": "Cloud Rabbits",
      "brief": "two tiny translucent rabbit-shaped cloud spirits flanking an open center",
      "description": "Two cloud rabbits hop beside you."
    },
    {
      "id": "lotus-wind-chimes",
      "name": "Wind Chime Halo",
      "brief": "a shallow overhead lotus ring suspending five very short glowing chimes",
      "description": "Gentle chimes sparkle above you."
    },
    {
      "id": "aurora-curtain",
      "name": "Aurora Wings",
      "brief": "two translucent flowing aurora ribbons framing a clear central body-sized gap",
      "description": "Soft sky colors glow beside you."
    }
  ],
  "furniture": [
    {
      "id": "crescent-sofa",
      "name": "Crescent Sofa",
      "brief": "a small crescent-backed wooden sofa with ivory cushions",
      "description": "A cozy seat for two friends."
    },
    {
      "id": "round-moon-door-screen",
      "name": "Moon Door Screen",
      "brief": "a freestanding circular carved screen with open central lattice",
      "description": "A little moon door for your room."
    },
    {
      "id": "bamboo-bunk-bed",
      "name": "Bamboo Bunk",
      "brief": "a compact bamboo bunk bed with two sleeping levels and side ladder",
      "description": "Two cozy beds for sleepy friends."
    },
    {
      "id": "lotus-petal-chair",
      "name": "Lotus Chair",
      "brief": "a single deep petal-shaped chair with carved leaf legs",
      "description": "Sit inside a wooden blossom."
    },
    {
      "id": "cloud-dressing-mirror",
      "name": "Cloud Mirror",
      "brief": "a tall oval dressing mirror on two carved cloud feet",
      "description": "See your new adventure outfit."
    },
    {
      "id": "scroll-display-stand",
      "name": "Scroll Stand",
      "brief": "a tall sloped wooden stand holding an open landscape scroll",
      "description": "A place for your favorite picture."
    },
    {
      "id": "jade-fireplace",
      "name": "Jade Hearth",
      "brief": "a compact freestanding jade-tile hearth with a safe glowing crystal fire",
      "description": "A warm glow for quiet evenings."
    },
    {
      "id": "moon-reading-nook",
      "name": "Reading Nook",
      "brief": "a small circular pod chair with inset cushion and open front",
      "description": "Curl up with a good story."
    },
    {
      "id": "bamboo-washstand",
      "name": "Wash Stand",
      "brief": "a wooden washstand with a porcelain basin and folded towel",
      "description": "Wash up after your adventure."
    },
    {
      "id": "lotus-sideboard",
      "name": "Lotus Sideboard",
      "brief": "a long low cabinet with sliding lotus-cutout doors",
      "description": "Keep your room treasures tidy."
    },
    {
      "id": "cloud-canopy-bed",
      "name": "Cloud Canopy Bed",
      "brief": "a four-poster small bed with airy ivory canopy and carved cloud posts",
      "description": "Dream beneath a soft canopy."
    },
    {
      "id": "garden-potting-bench",
      "name": "Potting Bench",
      "brief": "a wooden potting bench with empty clay pots and a seed drawer",
      "description": "Grow a tiny garden at home."
    },
    {
      "id": "moon-puppet-stage",
      "name": "Puppet Stage",
      "brief": "a small carved wood puppet theater with tied-open silk curtains",
      "description": "Put on a show for your friends."
    },
    {
      "id": "silk-loom-stand",
      "name": "Silk Loom",
      "brief": "a compact standing wooden loom with a half-woven ivory cloth",
      "description": "Weave a little piece of magic."
    },
    {
      "id": "cloud-piano",
      "name": "Cloud Piano",
      "brief": "a compact upright wooden toy piano with ivory keys and curved legs",
      "description": "Play a tune in your room."
    },
    {
      "id": "bamboo-rocking-chair",
      "name": "Rocking Chair",
      "brief": "a woven bamboo rocking chair with curved rockers",
      "description": "Rock gently after a long day."
    },
    {
      "id": "lotus-chest-bench",
      "name": "Treasure Bench",
      "brief": "a padded bench sitting atop an openable brass-bound storage trunk",
      "description": "A seat that keeps treasures safe."
    },
    {
      "id": "round-tea-pavilion",
      "name": "Tea Canopy",
      "brief": "a small freestanding tea canopy with four thin posts and an empty floor",
      "description": "Make a quiet corner for tea."
    },
    {
      "id": "cloud-corner-shelf",
      "name": "Corner Shelf",
      "brief": "a triangular three-tier carved wooden corner shelf",
      "description": "Give little treasures their own home."
    },
    {
      "id": "moon-spinning-wheel",
      "name": "Spinning Wheel",
      "brief": "a compact wooden spinning wheel with ivory yarn and a low seat",
      "description": "Spin soft yarn for your friends."
    }
  ],
  "floor": [
    {
      "id": "ceramic-lotus-vase",
      "name": "Lotus Vase",
      "brief": "a squat ceramic vase holding three lotus seed pods",
      "description": "A little vase for your floor."
    },
    {
      "id": "folded-paper-city",
      "name": "Paper Village",
      "brief": "a tiny cluster of folded paper houses on a shallow wooden tray",
      "description": "Make a village for tiny friends."
    },
    {
      "id": "bamboo-water-wheel",
      "name": "Water Wheel",
      "brief": "a small decorative bamboo water wheel in a shallow sealed basin",
      "description": "A tiny wheel beside your feet."
    },
    {
      "id": "moon-puzzle-board",
      "name": "Moon Puzzle",
      "brief": "a flat circular wooden puzzle with removable moon-phase shapes",
      "description": "Put the little moons together."
    },
    {
      "id": "jade-stone-turtle",
      "name": "Stone Turtle",
      "brief": "a smooth hand-carved jade turtle statue on a tiny flat base",
      "description": "A quiet turtle guards your room."
    },
    {
      "id": "cloud-yarn-basket",
      "name": "Yarn Basket",
      "brief": "a low woven basket holding three balls of yarn and rounded needles",
      "description": "Keep soft yarn in a cozy basket."
    },
    {
      "id": "lotus-tea-tray",
      "name": "Tea Tray",
      "brief": "a low wooden tea tray with one small pot and two cups",
      "description": "Share a pretend cup of tea."
    },
    {
      "id": "star-kaleidoscope",
      "name": "Star Scope",
      "brief": "a short ornate wooden kaleidoscope resting on a small stand",
      "description": "See a world of tiny stars."
    },
    {
      "id": "folded-camping-stool",
      "name": "Camp Stool",
      "brief": "a miniature folding cloth camp stool with bamboo crossed legs",
      "description": "A little seat for a tired friend."
    },
    {
      "id": "cloud-treasure-map",
      "name": "Treasure Map",
      "brief": "an open parchment map weighted by two smooth stones",
      "description": "Plan your next room adventure."
    },
    {
      "id": "little-mushroom-pot",
      "name": "Mushroom Pot",
      "brief": "a ceramic mushroom-shaped planter with tiny fern",
      "description": "Grow a tiny forest corner."
    },
    {
      "id": "pearl-shell-bowl",
      "name": "Shell Bowl",
      "brief": "a shallow scalloped shell bowl filled with smooth pebbles",
      "description": "Collect your smoothest little stones."
    },
    {
      "id": "bamboo-birdhouse",
      "name": "Bird House",
      "brief": "a low small wooden birdhouse on two short feet",
      "description": "A cozy house for pretend birds."
    },
    {
      "id": "lotus-tile-path",
      "name": "Lotus Tiles",
      "brief": "three flat flower-shaped ceramic stepping tiles",
      "description": "Make a tiny flower path."
    },
    {
      "id": "cloud-coin-chest",
      "name": "Coin Chest",
      "brief": "a palm-sized open wooden chest with a few oversized brass game coins",
      "description": "A little chest for pretend treasure."
    },
    {
      "id": "silk-doll-cradle",
      "name": "Doll Cradle",
      "brief": "a small curved wooden cradle with an empty ivory quilt",
      "description": "A soft bed for a little doll."
    },
    {
      "id": "wooden-duck-pull",
      "name": "Wooden Duck",
      "brief": "a carved duck on four tiny wheels with a short curled pull cord",
      "description": "A little duck waits for a walk."
    },
    {
      "id": "moon-scent-burner",
      "name": "Moon Bowl",
      "brief": "a small lidded bronze decorative bowl shaped like a crescent, no smoke",
      "description": "A shiny moon bowl for your room."
    },
    {
      "id": "bamboo-domino-tray",
      "name": "Domino Tray",
      "brief": "a shallow bamboo tray with rounded ivory domino tiles",
      "description": "Build a trail with little tiles."
    },
    {
      "id": "cloud-balance-stones",
      "name": "Balance Stones",
      "brief": "five rounded wooden balancing blocks in different organic shapes",
      "description": "Stack a little tower of calm."
    }
  ],
  "rooms": [
    {
      "id": "cloud-clocktower",
      "name": "Cloud Clocktower",
      "brief": "a brass-and-walnut clocktower room with exposed circular gear carvings, distant floating clock towers in daylight",
      "description": "Gear towers rise above clouds."
    },
    {
      "id": "moon-mushroom-hall",
      "name": "Mushroom Hall",
      "brief": "an empty ivory mushroom-stem house interior with curved organic beams, glowing giant mushroom forest outside",
      "description": "A glowing mushroom forest."
    },
    {
      "id": "jade-train-carriage",
      "name": "Sky Train Room",
      "brief": "a carved wooden fantasy train carriage with brass luggage rails, a long sky railway crossing mountains outside",
      "description": "A railway above the clouds."
    },
    {
      "id": "lotus-waterfall-room",
      "name": "Waterfall Hall",
      "brief": "a pale sandstone hall with lotus-carved pillars, broad tiered waterfalls and mossy rocks outside",
      "description": "Waterfalls in a green valley."
    },
    {
      "id": "silk-balloon-cabin",
      "name": "Balloon Cabin",
      "brief": "a woven basket-and-silk balloon cabin with braided overhead ropes, distant hot-air balloons above farmland outside",
      "description": "Balloons over patchwork fields."
    },
    {
      "id": "cloud-bakery-room",
      "name": "Bread House",
      "brief": "a warm terracotta room with wheat-carved plaster arches and empty counters built into walls, golden wheat fields outside",
      "description": "Golden wheat fields in sunshine."
    },
    {
      "id": "pearl-shell-room",
      "name": "Shell House",
      "brief": "a pearlescent spiral shell interior with ribbed organic walls, calm sunlit beach and tide pools outside",
      "description": "A quiet beach with tide pools."
    },
    {
      "id": "jade-volcano-room",
      "name": "Ember Lodge",
      "brief": "a dark basalt lodge with copper inlay and softly glowing lava cracks high in walls, distant calm volcanic mountains outside",
      "description": "Warm volcanic mountains at dusk."
    },
    {
      "id": "lotus-rice-terrace",
      "name": "Rice Terrace Hall",
      "brief": "an ochre plaster and cedar room with carved rice-leaf trim, stepped emerald rice terraces outside",
      "description": "Green rice fields on hills."
    },
    {
      "id": "cloud-windmill-room",
      "name": "Windmill Room",
      "brief": "a pale timber windmill interior with visible ceiling spokes and carved grain motifs, green hills and windmills outside",
      "description": "Windmills across rolling hills."
    },
    {
      "id": "moon-ice-crystal",
      "name": "Ice Crystal Room",
      "brief": "a softly glowing blue ice room with faceted frost columns and warm wooden floor, frozen lake and snowy pine trees outside",
      "description": "A frozen lake and snowy pines."
    },
    {
      "id": "jade-bonsai-hall",
      "name": "Bonsai Hall",
      "brief": "a serene stone-and-cedar hall with shallow moss niches high on walls, gigantic bonsai-shaped trees and misty mountains outside",
      "description": "Giant bonsai trees in the mist."
    },
    {
      "id": "cloud-lighthouse",
      "name": "Lighthouse Room",
      "brief": "an ivory cylindrical lighthouse interior with brass ribbed trim, rocky coast and distant sailing boats outside",
      "description": "Sailboats beside a rocky coast."
    },
    {
      "id": "lotus-canyon-hall",
      "name": "Canyon Hall",
      "brief": "a terracotta cave hall with layered sandstone walls and copper lattice, deep red canyons and stone bridges outside",
      "description": "Stone bridges across a red canyon."
    },
    {
      "id": "moon-meteor-room",
      "name": "Meteor Hall",
      "brief": "a midnight stone observatory room with subtle embedded meteor crystals, a starry meteor shower above floating islands outside",
      "description": "Shooting stars above floating islands."
    },
    {
      "id": "jade-fern-room",
      "name": "Fern Conservatory",
      "brief": "an empty curved glass and carved wood conservatory with fern-pattern ribs, giant fern forest and morning dew outside",
      "description": "A giant fern forest after rain."
    },
    {
      "id": "cloud-porcelain-room",
      "name": "Porcelain Hall",
      "brief": "a glazed ivory ceramic hall with blue relief peony columns, tranquil tiled-roof village and canals outside",
      "description": "A peaceful village beside canals."
    },
    {
      "id": "lotus-rainbow-hall",
      "name": "Rainbow Hall",
      "brief": "an empty translucent glass hall with soft prismatic column edges and warm wood floor, rainbow over a broad mountain valley outside",
      "description": "A rainbow across the valley."
    },
    {
      "id": "moon-pine-temple",
      "name": "Pine Temple",
      "brief": "a rustic dark cedar temple room with carved pinecone brackets, ancient pine trees and a narrow snowy mountain trail outside",
      "description": "Ancient pines beside a snowy trail."
    },
    {
      "id": "jade-sandglass-room",
      "name": "Sandglass Hall",
      "brief": "an empty amber sandstone hall with hourglass-shaped columns and fine brass trim, rolling dunes with distant crystal towers outside",
      "description": "Crystal towers beyond golden dunes."
    }
  ],
  "shoes": [
    {
      "id": "lotus-ballet-slippers",
      "name": "Dance Shoes",
      "brief": "soft ballet slippers with crossed ribbons and rounded toes",
      "description": "Light slippers for a little dance."
    },
    {
      "id": "cloud-sport-sandals",
      "name": "River Sandals",
      "brief": "open rubber-soled sandals with three broad fabric straps",
      "description": "Splash along a little river."
    },
    {
      "id": "jade-monk-straps",
      "name": "Double Buckle Shoes",
      "brief": "low leather monk-strap shoes with two tiny buckles",
      "description": "Two buckles keep your feet snug."
    },
    {
      "id": "moon-chelsea-boots",
      "name": "Pull On Boots",
      "brief": "ankle-high leather Chelsea boots with elastic side panels",
      "description": "Pull on your boots and go."
    },
    {
      "id": "pearl-fisherman-sandals",
      "name": "Woven Strap Sandals",
      "brief": "closed-toe fisherman sandals with interwoven leather straps",
      "description": "Woven straps for sunny walks."
    },
    {
      "id": "bamboo-canvas-socks",
      "name": "Sock Shoes",
      "brief": "stretchy knit sock shoes with a thin flexible sole",
      "description": "Soft shoes hug your feet."
    },
    {
      "id": "cloud-wing-shoes",
      "name": "Wing Shoes",
      "brief": "ankle shoes with small sculpted feather wings at outer ankles",
      "description": "Little wings beside your feet."
    },
    {
      "id": "lotus-petal-boots",
      "name": "Petal Boots",
      "brief": "short boots made from overlapping broad petal-shaped leather panels",
      "description": "Walk through a flower dream."
    },
    {
      "id": "jade-scale-shoes",
      "name": "Scale Shoes",
      "brief": "low shoes with small overlapping jade-shaped smooth scales",
      "description": "Tiny scales protect your toes."
    },
    {
      "id": "moon-bell-slippers",
      "name": "Bell Slippers",
      "brief": "soft backless leather slippers with a single small bell above each toe",
      "description": "Little bells follow your steps."
    },
    {
      "id": "bamboo-rope-boots",
      "name": "Rope Boots",
      "brief": "short woven rope boots with thick braided collars and flat soles",
      "description": "Braided boots for mountain paths."
    },
    {
      "id": "cloud-cuff-sneakers",
      "name": "Fold Cuff Shoes",
      "brief": "low sneakers with broad folded fabric ankle cuffs and one toggle",
      "description": "Fold the cuffs and start exploring."
    },
    {
      "id": "lotus-platform-clogs",
      "name": "Platform Clogs",
      "brief": "low safe wooden platform clogs with two wide embroidered cross straps",
      "description": "Wooden steps for a garden walk."
    },
    {
      "id": "jade-pouch-shoes",
      "name": "Pocket Boots",
      "brief": "short soft leather boots with a tiny side pouch and wrapped ankle tie",
      "description": "Tiny pockets beside your ankles."
    },
    {
      "id": "moon-button-spats",
      "name": "Button Shoes",
      "brief": "low boots with ivory buttoned spats covering the front instep",
      "description": "Neat buttons for a special day."
    },
    {
      "id": "bamboo-net-shoes",
      "name": "Net Shoes",
      "brief": "open net-woven cord shoes over cream socks with leather toe cap",
      "description": "Airy shoes for sunny paths."
    },
    {
      "id": "cloud-frog-shoes",
      "name": "Frog Shoes",
      "brief": "round soft shoes with two little padded frog eyes above each toe",
      "description": "Hop along with friendly frog shoes."
    },
    {
      "id": "lotus-carved-sabots",
      "name": "Wooden Shoes",
      "brief": "rounded carved wooden sabots with soft padded open heel rims",
      "description": "Smooth wooden shoes for the garden."
    },
    {
      "id": "jade-cross-wraps",
      "name": "Wrap Shoes",
      "brief": "flat canvas shoes with wide crisscross cloth wraps around the instep",
      "description": "Wrap your feet for a quiet walk."
    },
    {
      "id": "moon-quilted-mules",
      "name": "Quilted Slippers",
      "brief": "closed-toe padded quilted house mules with short raised heel backs",
      "description": "Cozy slippers for your room."
    }
  ]
};
const accessory = (id: string) => `/assets/room/accessories/${id}-v1.png`;
const basic = ({id,name,description}: {id:string;name:string;description:string}) => ({id,name,description});
export const FORTY_OUTFITS = DESIGNS.outfits.map(basic);
export const FORTY_SHOES = DESIGNS.shoes.map(item => ({...basic(item),cost:2}));
export const FORTY_HEADS = DESIGNS.head.map(item => ({...basic(item),cost:2}));
export const FORTY_HEAD_FITS: Record<string,{scale:number;maxHeight:number;drop:number}> = Object.fromEntries(DESIGNS.head.map(item => [item.id,{scale:1.45,maxHeight:.85,drop:.28}]));
for(const id of ["lotus-hairpins","tea-leaf-fascinator","crane-wing-hairclip"]) FORTY_HEAD_FITS[id]={scale:1,maxHeight:.5,drop:.04};
for(const id of ["cloud-chef-toque","tiny-top-hat"]) FORTY_HEAD_FITS[id]={scale:1.35,maxHeight:1.1,drop:.22};
export const FORTY_HANDS = DESIGNS.hand.map(item => ({...basic(item),image:accessory(item.id),cost:2,grip:[.5,.76] as [number,number],height:["cloud-trident","bamboo-butterfly-net","cloud-wood-paddle","cloud-rake"].includes(item.id)?170:125,angle:-.12}));
export const FORTY_BACKS = DESIGNS.back.map(item => ({...basic(item),image:accessory(item.id),cost:3,slot:"back" as const}));
export const FORTY_CHARMS = DESIGNS.charms.map(item => ({...basic(item),image:accessory(item.id),cost:2,slot:"aura" as const}));
export const FORTY_ROOMS = DESIGNS.rooms.map(({id,name})=>({id,name,cost:5,image:`/assets/room/backgrounds/${id}-room-v1.png`,shell:`/assets/room/backgrounds/${id}-room-v1.png`,distance:`/assets/room/backgrounds/${id}-distance-v1.png`,windowPath:"M442 153H1228V494H442Z"}));
export const FORTY_FURNITURE = DESIGNS.furniture.map(({id,name})=>({id,name,cost:3,image:`/assets/room/decorations/${id}-v1.png`,kind:"furniture" as const,size:"large" as const}));
export const FORTY_FLOOR = DESIGNS.floor.map(({id,name})=>({id,name,cost:1,image:`/assets/room/decorations/${id}-v1.png`,kind:"toy" as const,size:"small" as const}));
export const FORTY_FLAT_FLOOR = ["moon-puzzle-board","cloud-treasure-map","lotus-tile-path","bamboo-domino-tray","lotus-tea-tray"];

