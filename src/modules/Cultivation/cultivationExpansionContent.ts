import type { CultivationQuest, CultivationTurn } from "@/modules/Cultivation/cultivationContent";

const GUIDE_IMAGE = "/assets/cultivation/little-sage-with-sword.png";
const turn = (id: string, prompt: string, goal: string, easy: string, normal: string, hard: string): CultivationTurn => ({ id, prompt, goal, hints: { 1: easy, 2: normal, 3: hard } });
const quest = (data: Omit<CultivationQuest, "guideName" | "guideImage">): CultivationQuest => ({ ...data, guideName: "Your guide", guideImage: GUIDE_IMAGE });

export const CULTIVATION_EXPANSION_QUESTS: CultivationQuest[] = [
  quest({
    id: "cultivation-g1-cloud-fox-ice", grade: 1, order: 6, title: "Cloud Fox and the Icy Bowl", location: "Frost Kitchen", beastName: "Cloud Fox", beastImage: "/assets/cultivation/cloud-fox.png",
    opening: "My water is frozen. It is hard ice now.", choicePrompt: "What can safely melt the ice for Cloud Fox?",
    choices: [
      { emoji: "☀️", label: "Warm Sunlight", response: "The warm sunlight slowly melts the ice into water.", correct: true },
      { emoji: "❄️", label: "More Snow", response: "More snow will keep the bowl cold.", correct: false },
      { emoji: "🧊", label: "Ice Cube", response: "Another ice cube will not melt the frozen water.", correct: false },
      { emoji: "🌬️", label: "Cold Wind", response: "The cold wind makes the bowl even colder.", correct: false },
    ],
    successLine: "The ice melted. I have water again!", targetWords: ["ice", "frozen", "hard", "melt", "warm", "sunlight", "water", "bowl", "cold", "slowly"],
    turns: [
      turn("cultivation-g1-cloud-ice-state", "Tell Cloud Fox what is in the bowl.", "say the water is frozen", "Ice.", "The water is frozen.", "The cold water has turned into hard ice."),
      turn("cultivation-g1-cloud-ice-help", "Tell Cloud Fox how the sun can help.", "say sunlight melts ice", "Sun melts ice.", "Warm sunlight melts the ice.", "Warm sunlight can slowly melt the frozen water."),
      turn("cultivation-g1-cloud-ice-change", "Describe what changed in the bowl.", "contrast ice and water", "Ice to water.", "The ice became water.", "The hard ice melted and became water again."),
    ], reward: { name: "Sun Drop", icon: "☀️" },
  }),
  quest({
    id: "cultivation-g1-moon-bunny-bell", grade: 1, order: 7, title: "Moon Bunny and the Quiet Bell", location: "Mist Garden", beastName: "Moon Bunny", beastImage: "/assets/cultivation/moon-bunny.png",
    opening: "My friend is lost in the mist. She can hear me, but she cannot see me.", choicePrompt: "What should Moon Bunny use to help her friend find the path?",
    choices: [
      { emoji: "🔔", label: "Loud Bell", response: "The clear bell sound guides her friend through the mist.", correct: true },
      { emoji: "🤫", label: "Quiet Pillow", response: "The pillow makes no guiding sound.", correct: false },
      { emoji: "🖼️", label: "Small Picture", response: "Her friend cannot see the picture through the mist.", correct: false },
      { emoji: "🌫️", label: "More Mist", response: "More mist makes the path harder to see.", correct: false },
    ],
    successLine: "She heard the bell and found me!", targetWords: ["bell", "sound", "hear", "quiet", "loud", "mist", "lost", "friend", "guide", "ring"],
    turns: [
      turn("cultivation-g1-moon-bell-problem", "Tell Moon Bunny why her friend needs help.", "say friend is lost", "Friend is lost.", "Her friend is lost in the mist.", "Moon Bunny's friend is lost because she cannot see through the mist."),
      turn("cultivation-g1-moon-bell-action", "Tell Moon Bunny what to do with the bell.", "tell Moon Bunny to ring the bell; accept ring it or another meaningful short phrase", "Ring the bell.", "Ring the loud bell.", "Moon Bunny should ring the bell so her friend can hear it."),
      turn("cultivation-g1-moon-bell-result", "Say how the sound helped.", "say sound guided friend", "The bell guided her friend.", "The bell guided her friend.", "The loud bell sound guided her friend back to the path."),
    ], reward: { name: "Echo Bell", icon: "🔔" },
  }),
  quest({
    id: "cultivation-g1-leaf-deer-hungry", grade: 1, order: 8, title: "Leaf Deer and the Hungry Sparrow", location: "Berry Grove", beastName: "Leaf Deer", beastImage: "/assets/cultivation/leaf-deer.png",
    opening: "The little sparrow has an empty tummy. It is hungry.", choicePrompt: "What should Leaf Deer bring for the sparrow to eat?",
    choices: [
      { emoji: "🫐", label: "Soft Berries", response: "The sparrow can safely eat the small soft berries.", correct: true },
      { emoji: "🪨", label: "Hard Stones", response: "Stones are not food.", correct: false },
      { emoji: "🧼", label: "Blue Soap", response: "Soap is for washing, not eating.", correct: false },
      { emoji: "🧸", label: "Toy Bear", response: "The toy is friendly, but it is not food.", correct: false },
    ],
    successLine: "The sparrow ate the berries and chirped happily!", targetWords: ["hungry", "food", "eat", "berries", "soft", "small", "tummy", "sparrow", "share", "empty"],
    turns: [
      turn("cultivation-g1-leaf-hungry-feeling", "Ask if the sparrow is hungry.", "ask whether sparrow is hungry", "Hungry?", "Are you hungry?", "Little sparrow, are you hungry?"),
      turn("cultivation-g1-leaf-hungry-offer", "Offer the berries to the sparrow.", "offer berries", "Berries for you.", "You can eat these berries.", "I can share these soft berries with you."),
      turn("cultivation-g1-leaf-hungry-kind", "Say one kind thing after it eats.", "kind response", "Feel better!", "I hope you feel better.", "I am happy your tummy is not empty now."),
    ], reward: { name: "Berry Charm", icon: "🫐" },
  }),
  quest({
    id: "cultivation-g1-fire-bird-nest", grade: 1, order: 9, title: "Fire Bird and the Broken Nest", location: "Pine Ridge", beastName: "Fire Bird", beastImage: "/assets/cultivation/fire-bird.png",
    opening: "The wind broke my nest. There is a big hole in it.", choicePrompt: "What can Fire Bird use to fix the nest?",
    choices: [
      { emoji: "🌿", label: "Soft Twigs", response: "The twigs fit together and close the hole.", correct: true },
      { emoji: "💧", label: "Cup of Water", response: "Water makes the nest wet but does not fix it.", correct: false },
      { emoji: "🎈", label: "Red Balloon", response: "The balloon may fly away in the wind.", correct: false },
      { emoji: "🧊", label: "Cold Ice", response: "Ice will melt and leave the hole open.", correct: false },
    ],
    successLine: "The twigs fixed the nest. It is safe again!", targetWords: ["broken", "fix", "nest", "hole", "twig", "safe", "wind", "build", "soft", "close"],
    turns: [
      turn("cultivation-g1-fire-nest-problem", "Describe the nest before it is fixed.", "say nest is broken", "Broken nest.", "The nest is broken.", "The strong wind broke the nest and made a hole."),
      turn("cultivation-g1-fire-nest-plan", "Tell Fire Bird how the twigs help.", "say twigs close hole", "Twigs fix it.", "The twigs close the hole.", "Fire Bird can use soft twigs to fix the hole."),
      turn("cultivation-g1-fire-nest-result", "Describe the nest now.", "say nest is safe", "Safe nest.", "The nest is safe now.", "The fixed nest is closed, warm, and safe again."),
    ], reward: { name: "Nest Knot", icon: "🪢" },
  }),
  quest({
    id: "cultivation-g1-stone-cub-shelf", grade: 1, order: 10, title: "Stone Cub and the High Shelf", location: "Scroll Room", beastName: "Stone Cub", beastImage: "/assets/cultivation/stone-cub.png",
    opening: "The blue scroll is on a high shelf. I cannot reach it.", choicePrompt: "What should Stone Cub use to reach the scroll safely?",
    choices: [
      { emoji: "🪜", label: "Strong Step Ladder", response: "The sturdy ladder helps Stone Cub reach the shelf safely.", correct: true },
      { emoji: "⚽", label: "Rolling Ball", response: "Standing on a rolling ball is not safe.", correct: false },
      { emoji: "🧻", label: "Paper Tower", response: "The paper tower will fall down.", correct: false },
      { emoji: "🧹", label: "Throw a Broom", response: "Throwing a broom may damage the scroll.", correct: false },
    ],
    successLine: "I climbed safely and reached the blue scroll!", targetWords: ["high", "low", "shelf", "reach", "ladder", "climb", "strong", "safe", "scroll", "step"],
    turns: [
      turn("cultivation-g1-stone-shelf-place", "Tell Stone Cub where the scroll is.", "say scroll is high", "High shelf.", "It is on the high shelf.", "The blue scroll is on a shelf high above Stone Cub."),
      turn("cultivation-g1-stone-shelf-tool", "Tell Stone Cub what tool to use.", "recommend ladder", "Use the ladder.", "Use the strong ladder.", "Stone Cub should use the strong step ladder."),
      turn("cultivation-g1-stone-shelf-safety", "Tell Stone Cub how to climb safely.", "give simple safety instruction", "Climb slowly.", "Climb slowly and hold on.", "Climb each step slowly and hold the ladder firmly."),
    ], reward: { name: "Sky Step", icon: "🪜" },
  }),

  quest({
    id: "cultivation-g2-cloud-fox-echo", grade: 2, order: 6, title: "Cloud Fox and the Echo Cave", location: "Whisper Cavern", beastName: "Cloud Fox", beastImage: "/assets/cultivation/cloud-fox.png",
    opening: "Two tunnels look the same, but a water bell rings beyond one of them.", choicePrompt: "How can Cloud Fox find the tunnel that leads to the bell?",
    choices: [
      { emoji: "👂", label: "Listen to Each Echo", response: "The clearer bell echo reveals the correct tunnel.", correct: true },
      { emoji: "🙈", label: "Close Both Ears", response: "Closed ears cannot compare the sounds.", correct: false },
      { emoji: "🎲", label: "Choose at Random", response: "A random choice ignores the useful sound clue.", correct: false },
      { emoji: "🏃", label: "Run into Both", response: "Cloud Fox cannot safely enter both tunnels at once.", correct: false },
    ],
    successLine: "The clear echo led us to the water bell!", targetWords: ["echo", "tunnel", "listen", "sound", "clear", "compare", "same", "different", "bell", "beyond"],
    turns: [
      turn("cultivation-g2-cloud-echo-compare", "The bell sounds clear in the left tunnel and faint in the right. Compare the two sounds.", "compare clear and faint echoes", "One is clear.", "One echo is clearer.", "The left tunnel has a clearer bell echo than the right tunnel."),
      turn("cultivation-g2-cloud-echo-choice", "Tell Cloud Fox which clue to follow.", "follow clearer echo", "Follow the clear sound.", "Follow the clearer bell echo.", "Cloud Fox should follow the tunnel with the clearest bell echo."),
      turn("cultivation-g2-cloud-echo-reason", "Explain why listening worked.", "explain sound comes from bell", "The bell made sound.", "The echo came from the bell.", "Listening worked because the bell sound echoed through the correct tunnel."),
    ], reward: { name: "Echo Crystal", icon: "🔊" },
  }),
  quest({
    id: "cultivation-g2-moon-bunny-tea", grade: 2, order: 7, title: "Moon Bunny and the Tea Recipe", location: "Jade Teahouse", beastName: "Moon Bunny", beastImage: "/assets/cultivation/moon-bunny.png",
    opening: "The recipe needs two mint leaves, but the bowl has five.", choicePrompt: "What should Moon Bunny do before making the tea?",
    choices: [
      { emoji: "2️⃣", label: "Count Out Two Leaves", response: "Two leaves match the recipe exactly.", correct: true },
      { emoji: "5️⃣", label: "Use All Five Leaves", response: "Five leaves are more than the recipe needs.", correct: false },
      { emoji: "🗑️", label: "Throw Every Leaf Away", response: "The tea still needs two mint leaves.", correct: false },
      { emoji: "🪨", label: "Add Two Stones", response: "Stones cannot replace mint leaves.", correct: false },
    ],
    successLine: "Two mint leaves made the tea taste just right!", targetWords: ["recipe", "count", "exactly", "mint", "leaf", "five", "two", "more", "fewer", "measure"],
    turns: [
      turn("cultivation-g2-moon-tea-need", "How many mint leaves does the recipe need?", "state two leaves", "Two leaves.", "It needs two mint leaves.", "The recipe says Moon Bunny needs exactly two mint leaves."),
      turn("cultivation-g2-moon-tea-compare", "Compare five leaves with two leaves.", "say five is more", "Five is more.", "Five is more than two.", "Five leaves are three more than the recipe needs."),
      turn("cultivation-g2-moon-tea-process", "Explain what Moon Bunny should do.", "count and use two", "Count two leaves.", "Count out two and use them.", "Moon Bunny should count exactly two leaves and return the extras."),
    ], reward: { name: "Mint Cup", icon: "🍵" },
  }),
  quest({
    id: "cultivation-g2-leaf-deer-seeds", grade: 2, order: 8, title: "Leaf Deer and the Mixed Seeds", location: "Seed Pavilion", beastName: "Leaf Deer", beastImage: "/assets/cultivation/leaf-deer.png",
    opening: "Round bean seeds and long rice seeds are mixed in one basket.", choicePrompt: "What is the best way to prepare the seeds for two garden beds?",
    choices: [
      { emoji: "🫘", label: "Sort by Shape", response: "Sorting round and long seeds makes two clear groups.", correct: true },
      { emoji: "🌪️", label: "Toss Them in the Wind", response: "The wind may scatter and lose the seeds.", correct: false },
      { emoji: "🫙", label: "Hide the Basket", response: "Hiding the basket does not make two groups.", correct: false },
      { emoji: "✂️", label: "Cut Every Seed", response: "Cut seeds may not grow.", correct: false },
    ],
    successLine: "Round seeds here, long seeds there—both beds are ready!", targetWords: ["sort", "group", "shape", "round", "long", "mixed", "same", "different", "basket", "prepare"],
    turns: [
      turn("cultivation-g2-leaf-seeds-feature", "Describe the two seed shapes.", "identify round and long", "Round and long.", "Bean seeds are round; rice seeds are long.", "The bean seeds are round, while the rice seeds are long."),
      turn("cultivation-g2-leaf-seeds-sort", "Tell Leaf Deer how to sort them.", "group by shape", "Sort by shape.", "Put round seeds in one group.", "Group the round seeds together and the long seeds together."),
      turn("cultivation-g2-leaf-seeds-result", "Explain why sorting helps.", "explain beds need separate seeds", "Each bed gets one seed group.", "Each bed gets one seed group.", "Sorting helps Leaf Deer prepare the correct seeds for each garden bed."),
    ], reward: { name: "Seed Satchel", icon: "🫘" },
  }),
  quest({
    id: "cultivation-g2-fire-bird-shadow", grade: 2, order: 9, title: "Fire Bird and the Moving Shadow", location: "Sun Court", beastName: "Fire Bird", beastImage: "/assets/cultivation/fire-bird.png",
    opening: "In the morning, the tower shadow points west. Later, it points east.", choicePrompt: "What most likely caused the shadow to move?",
    choices: [
      { emoji: "☀️", label: "The Sun Changed Position", response: "As the sun moves across the sky, the shadow changes direction.", correct: true },
      { emoji: "🏯", label: "The Tower Walked Away", response: "The tower stayed in the same place.", correct: false },
      { emoji: "🖌️", label: "Someone Painted It", response: "Paint does not explain the changing direction.", correct: false },
      { emoji: "📦", label: "A Box Ate It", response: "A box cannot move the tower shadow.", correct: false },
    ],
    successLine: "The sun moved, so the tower shadow moved too!", targetWords: ["shadow", "morning", "later", "west", "east", "position", "direction", "sun", "move", "change"],
    turns: [
      turn("cultivation-g2-fire-shadow-before", "Where did the shadow point in the morning?", "state west", "West.", "It pointed west.", "In the morning, the tower shadow pointed west."),
      turn("cultivation-g2-fire-shadow-after", "Where did it point later?", "state east", "East.", "Later, it pointed east.", "Later in the day, the same shadow pointed east."),
      turn("cultivation-g2-fire-shadow-cause", "Explain why the direction changed.", "sun position caused change", "The sun moved.", "The sun changed position.", "The shadow changed direction because the sun moved across the sky."),
    ], reward: { name: "Sun Dial", icon: "🧭" },
  }),
  quest({
    id: "cultivation-g2-stone-cub-canal", grade: 2, order: 10, title: "Stone Cub and the Leaking Canal", location: "Terrace Fields", beastName: "Stone Cub", beastImage: "/assets/cultivation/stone-cub.png",
    opening: "Water leaks through a crack before it reaches the dry field.", choicePrompt: "What should Stone Cub do first to help the water reach the plants?",
    choices: [
      { emoji: "🧱", label: "Seal the Crack", response: "Sealing the crack keeps water inside the canal.", correct: true },
      { emoji: "🕳️", label: "Make the Crack Bigger", response: "A bigger crack will lose more water.", correct: false },
      { emoji: "🧽", label: "Dry the Plants", response: "The plants already need water.", correct: false },
      { emoji: "🚪", label: "Close the Field Gate", response: "The closed gate would block water from the field.", correct: false },
    ],
    successLine: "The sealed canal carries water all the way to the field!", targetWords: ["leak", "crack", "seal", "canal", "field", "reach", "before", "after", "lose", "repair"],
    turns: [
      turn("cultivation-g2-stone-canal-problem", "What happens before the water reaches the field?", "say water leaks", "Water leaks.", "Water leaks through the crack.", "Before reaching the field, water leaks out through the canal crack."),
      turn("cultivation-g2-stone-canal-first", "What should Stone Cub do first?", "seal crack first", "Seal the crack.", "First, seal the crack.", "Stone Cub should repair and seal the crack before sending more water."),
      turn("cultivation-g2-stone-canal-after", "Describe what happens after the repair.", "water reaches field", "Water reaches plants.", "The water reaches the field.", "After the crack is sealed, the canal carries water to the dry plants."),
    ], reward: { name: "Canal Seal", icon: "🧱" },
  }),

  quest({
    id: "cultivation-g3-cloud-fox-signal", grade: 3, order: 6, title: "Cloud Fox and the Fog Signal", location: "Cloud Harbor", beastName: "Cloud Fox", beastImage: "/assets/cultivation/cloud-fox.png",
    opening: "A rescue boat is hidden by thick fog. The crew can hear sounds but cannot see the shore.", choicePrompt: "Which signal will guide the boat most reliably?",
    choices: [
      { emoji: "🔔", label: "Ring a Steady Harbor Bell", response: "A steady repeating bell can be heard through the fog.", correct: true },
      { emoji: "🏳️", label: "Wave a Small Flag", response: "The crew cannot see a flag through thick fog.", correct: false },
      { emoji: "🖍️", label: "Draw a Shore Map", response: "The crew cannot receive the drawing from the water.", correct: false },
      { emoji: "🤫", label: "Wait in Silence", response: "Silence gives the boat no direction.", correct: false },
    ],
    successLine: "The steady bell guided the rescue boat safely home!", targetWords: ["signal", "steady", "reliable", "fog", "crew", "shore", "guide", "repeat", "visible", "sound"],
    turns: [
      turn("cultivation-g3-cloud-signal-limit", "What makes a visual signal unreliable here?", "fog blocks sight", "Fog blocks sight.", "The crew cannot see through fog.", "A visual signal is unreliable because thick fog hides the shore."),
      turn("cultivation-g3-cloud-signal-choice", "Choose the strongest signal and justify it.", "choose the steady bell and explain that the crew can hear its sound through fog; accept a short meaningful signal and reason", "Use a steady bell because they can hear.", "Use a steady bell because they can hear.", "A steady repeating bell is best because sound can travel through the fog."),
      turn("cultivation-g3-cloud-signal-pattern", "Describe how Cloud Fox should ring it.", "recommend steady repeat", "Ring it again.", "Ring it in a steady pattern.", "Cloud Fox should repeat the bell at a steady pace so the crew can follow it."),
    ], reward: { name: "Harbor Chime", icon: "🔔" },
  }),
  quest({
    id: "cultivation-g3-moon-bunny-map", grade: 3, order: 7, title: "Moon Bunny and the Torn Map", location: "Star Archive", beastName: "Moon Bunny", beastImage: "/assets/cultivation/moon-bunny.png",
    opening: "One map piece shows a river beside the temple. Another shows the same river below a bridge.", choicePrompt: "How should Moon Bunny decide where the pieces connect?",
    choices: [
      { emoji: "🧩", label: "Match Shared Landmarks", response: "The same river provides evidence for connecting the pieces.", correct: true },
      { emoji: "🎨", label: "Match Only the Paper Color", response: "Paper color does not show the map location.", correct: false },
      { emoji: "✂️", label: "Cut Off Every River", response: "Removing landmarks destroys useful evidence.", correct: false },
      { emoji: "🎲", label: "Place Pieces Randomly", response: "Random placement ignores the matching details.", correct: false },
    ],
    successLine: "The landmarks matched, and the mountain map is whole!", targetWords: ["landmark", "connect", "shared", "detail", "map", "piece", "evidence", "river", "bridge", "match"],
    turns: [
      turn("cultivation-g3-moon-map-detail", "Name a detail shared by both map pieces.", "identify river", "The river.", "Both pieces show the river.", "The same river appears on both torn map pieces."),
      turn("cultivation-g3-moon-map-evidence", "Both pieces show the same river. How can that help us connect them?", "match the shared river or join its sections; accept short meaningful explanation", "Match the river.", "Join the river sections.", "Match the river on both pieces to connect the map."),
      turn("cultivation-g3-moon-map-rule", "State a good rule for rebuilding a map.", "match shared landmarks", "Match landmarks.", "Match the same details.", "Connect map pieces by matching shared landmarks and nearby details."),
    ], reward: { name: "Archive Key", icon: "🗝️" },
  }),
  quest({
    id: "cultivation-g3-leaf-deer-habitat", grade: 3, order: 8, title: "Leaf Deer and the Empty Meadow", location: "Willow Meadow", beastName: "Leaf Deer", beastImage: "/assets/cultivation/leaf-deer.png",
    opening: "After all the berry bushes were removed, fewer birds visited the meadow.", choicePrompt: "Which action best restores the birds' habitat?",
    choices: [
      { emoji: "🌳", label: "Replant Native Berry Bushes", response: "Native bushes provide food and shelter for the birds.", correct: true },
      { emoji: "🧱", label: "Cover the Meadow with Stones", response: "Stones do not replace food or shelter.", correct: false },
      { emoji: "📢", label: "Play Loud Bird Sounds", response: "Sounds do not provide the resources birds need.", correct: false },
      { emoji: "🧹", label: "Remove Every Plant", response: "Removing more plants reduces the habitat further.", correct: false },
    ],
    successLine: "Food and shelter returned, and the birds came back!", targetWords: ["habitat", "restore", "native", "shelter", "resource", "meadow", "remove", "replant", "fewer", "provide"],
    turns: [
      turn("cultivation-g3-leaf-habitat-cause", "Why did fewer birds visit the meadow?", "bushes removed food shelter", "Bushes were gone.", "The birds lost food and shelter.", "Fewer birds came because removing the berry bushes took away food and shelter."),
      turn("cultivation-g3-leaf-habitat-solution", "Explain why native bushes are the best solution.", "provide needed resources", "They give food.", "They provide food and shelter.", "Native berry bushes restore the resources local birds need."),
      turn("cultivation-g3-leaf-habitat-predict", "Predict what will happen after the bushes grow.", "birds return", "Birds return.", "More birds will visit.", "When the habitat recovers, more birds will likely return to the meadow."),
    ], reward: { name: "Meadow Crest", icon: "🌳" },
  }),
  quest({
    id: "cultivation-g3-fire-bird-test", grade: 3, order: 9, title: "Fire Bird and the Warm Seed Test", location: "Flame Laboratory", beastName: "Fire Bird", beastImage: "/assets/cultivation/fire-bird.png",
    opening: "Fire Bird wants to test whether warmth helps seeds sprout faster.", choicePrompt: "Which plan makes the comparison fair?",
    choices: [
      { emoji: "🌱", label: "Use Equal Seeds and Water", response: "Keeping everything equal except temperature makes a fair test.", correct: true },
      { emoji: "💧", label: "Give One Pot Much More Water", response: "Different water amounts would change two conditions.", correct: false },
      { emoji: "🌻", label: "Use Two Different Seed Types", response: "Different seeds may sprout at different speeds.", correct: false },
      { emoji: "🪴", label: "Use Soil in Only One Pot", response: "A pot without soil is not a fair comparison.", correct: false },
    ],
    successLine: "Only the temperature changed, so the test is fair!", targetWords: ["experiment", "fair", "equal", "condition", "temperature", "compare", "seed", "sprout", "result", "change"],
    turns: [
      turn("cultivation-g3-fire-test-question", "What question is Fire Bird testing?", "whether warmth affects sprouting", "Does warmth help?", "Does warmth help seeds sprout faster?", "Fire Bird is testing whether warmer temperature helps seeds sprout faster."),
      turn("cultivation-g3-fire-test-control", "What should stay equal in both pots?", "keep seeds, water, soil, or light the same; accept one valid controlled condition or a sensible list; do not require every item; reject temperature because that is the condition being tested", "Same water.", "Use equal seeds, soil, and water.", "Both pots need the same seeds, soil, water, and light."),
      turn("cultivation-g3-fire-test-variable", "What is the one condition that should change?", "temperature only", "Temperature.", "Only temperature should change.", "The experiment should change only the temperature to make a fair comparison."),
    ], reward: { name: "Scholar Flame", icon: "🧪" },
  }),
  quest({
    id: "cultivation-g3-stone-cub-budget", grade: 3, order: 10, title: "Stone Cub and the Rope Bridge", location: "Silver Ravine", beastName: "Stone Cub", beastImage: "/assets/cultivation/stone-cub.png",
    opening: "The bridge needs ten strong rope loops, but Stone Cub has material for only eight.", choicePrompt: "Which plan meets the safety need without pretending there is enough rope?",
    choices: [
      { emoji: "⏸️", label: "Pause and Gather More Rope", response: "Waiting for enough strong rope protects everyone using the bridge.", correct: true },
      { emoji: "✂️", label: "Make Ten Thin Loops", response: "Thinner loops may not be strong enough.", correct: false },
      { emoji: "8️⃣", label: "Build with Eight and Say Nothing", response: "Ignoring the missing loops creates a safety risk.", correct: false },
      { emoji: "🧵", label: "Replace Rope with Thread", response: "Thread is not strong enough for a bridge.", correct: false },
    ],
    successLine: "Stone Cub gathered enough rope and built a safe bridge!", targetWords: ["constraint", "enough", "require", "safety", "risk", "pause", "gather", "strong", "material", "honest"],
    turns: [
      turn("cultivation-g3-stone-budget-constraint", "What constraint stops the bridge from being built now?", "not enough rope", "Not enough rope.", "Stone Cub has only eight loops.", "The plan requires ten loops, but Stone Cub has material for only eight."),
      turn("cultivation-g3-stone-budget-risk", "Explain the risk of making the loops thinner.", "thin loops may break", "They may break.", "Thin loops may not be strong.", "Thinner rope loops could break and make the bridge unsafe."),
      turn("cultivation-g3-stone-budget-decision", "Defend the safest decision.", "pause gather enough rope", "Get more rope.", "Pause and gather more rope.", "Stone Cub should wait for enough strong rope because safety is more important than speed."),
    ], reward: { name: "Guardian Rope", icon: "🪢" },
  }),
];
