import type { CultivationQuest, CultivationTurn } from "@/modules/Cultivation/cultivationContent";

const GUIDE_IMAGE = "/assets/cultivation/little-sage-with-sword.png";
const turn = (id: string, prompt: string, goal: string, easy: string, normal: string, hard: string): CultivationTurn => ({ id, prompt, goal, hints: { 1: easy, 2: normal, 3: hard } });
const quest = (data: Omit<CultivationQuest, "guideName" | "guideImage">): CultivationQuest => ({ ...data, guideName: "Your guide", guideImage: GUIDE_IMAGE });

export const CULTIVATION_ADVANCED_QUESTS: CultivationQuest[] = [
  quest({
    id: "cultivation-g2-cloud-fox-scroll", grade: 2, order: 1, title: "Cloud Fox and the Windy Scroll", location: "Wind Library", beastName: "Cloud Fox", beastImage: "/assets/cultivation/cloud-fox.png",
    opening: "The window is open, and the wind is lifting every page.", choicePrompt: "What will hold the scroll safely without hiding its words?",
    choices: [
      { emoji: "📎", label: "Paper Clip", response: "The clip holds the pages together without covering the words.", correct: true },
      { emoji: "🪣", label: "Water Bowl", response: "Water would damage the paper." , correct: false },
      { emoji: "🎨", label: "Dark Paint", response: "Paint would hide the writing.", correct: false },
      { emoji: "🪶", label: "Soft Feather", response: "The feather is too light to hold the pages.", correct: false },
    ],
    successLine: "The scroll is secure, and every word is safe!", targetWords: ["wind", "scroll", "paper", "clip", "hold", "loose", "before", "after", "because", "secure"],
    turns: [
      turn("cultivation-g2-cloud-scroll-before", "Describe what happened before the clip was used.", "describe loose pages in wind", "Pages flew.", "The wind moved the pages.", "Before the clip, the wind made the loose pages fly."),
      turn("cultivation-g2-cloud-scroll-after", "Describe the scroll after using the clip.", "describe secure scroll", "It is safe.", "The scroll is secure now.", "After using the clip, the scroll stays closed and secure."),
      turn("cultivation-g2-cloud-scroll-reason", "Explain why the clip was a good choice.", "explain clip holds paper", "It holds paper.", "The clip holds the paper.", "The clip is useful because it holds the pages without hiding the words."),
    ], reward: { name: "Wind Seal", icon: "📜" },
  }),
  quest({
    id: "cultivation-g2-moon-bunny-bridge", grade: 2, order: 2, title: "Moon Bunny and the Two Bridges", location: "Twin River", beastName: "Moon Bunny", beastImage: "/assets/cultivation/moon-bunny.png",
    opening: "One bridge is wide and strong. The other is narrow and cracked.", choicePrompt: "Which bridge is safer for Moon Bunny to cross?",
    choices: [
      { emoji: "🌉", label: "Wide Stone Bridge", response: "It is wide, strong, and safe to cross.", correct: true },
      { emoji: "🪵", label: "Narrow Cracked Bridge", response: "The cracks make this bridge unsafe.", correct: false },
      { emoji: "🧊", label: "Slippery Ice Path", response: "The ice is too slippery.", correct: false },
      { emoji: "🌊", label: "Deep River", response: "The river is not a bridge.", correct: false },
    ],
    successLine: "The wide bridge leads safely across the river!", targetWords: ["wide", "narrow", "strong", "weak", "compare", "choose", "cross", "safer", "bridge", "reason"],
    turns: [
      turn("cultivation-g2-moon-compare", "Compare the two bridges.", "compare a stated difference: wide versus narrow or strong versus cracked; accept one meaningful contrast without listing every property", "Wide and narrow.", "One is wide; one is narrow.", "The stone bridge is wider and stronger than the cracked bridge."),
      turn("cultivation-g2-moon-choose", "Tell Moon Bunny which bridge to choose.", "choose wide stone bridge", "Choose the wide bridge.", "Choose the wide stone bridge.", "Moon Bunny should cross the wide stone bridge."),
      turn("cultivation-g2-moon-reason", "Give a reason for your choice.", "explain safer because strong", "It is strong.", "It is safer because it is strong.", "The wide bridge is safer because it is strong and has no cracks."),
    ], reward: { name: "River Badge", icon: "🌉" },
  }),
  quest({
    id: "cultivation-g2-leaf-deer-seed", grade: 2, order: 3, title: "Leaf Deer and the Three Steps", location: "Jade Garden", beastName: "Leaf Deer", beastImage: "/assets/cultivation/leaf-deer.png",
    opening: "First, we made the soil ready. Then we planted the seed. It needs the next step to grow.", choicePrompt: "What should Leaf Deer do next?",
    choices: [
      { emoji: "🚿", label: "Water the Seed", response: "Water is the correct next step.", correct: true },
      { emoji: "📦", label: "Close It in a Box", response: "A closed box blocks the sunlight.", correct: false },
      { emoji: "🪨", label: "Cover It with Rocks", response: "Heavy rocks would stop the seedling.", correct: false },
      { emoji: "🧊", label: "Freeze the Soil", response: "Frozen soil will not help the seed grow.", correct: false },
    ],
    successLine: "Soil, seed, then water—the sprout can grow!", targetWords: ["first", "next", "last", "seed", "soil", "plant", "water", "grow", "order", "ready"],
    turns: [
      turn("cultivation-g2-leaf-first", "What did we do before planting the seed?", "say the soil was made ready before planting the seed; accept prepare soil or soil ready", "Make the soil ready.", "First, we made the soil ready.", "First, Leaf Deer made the soil ready for the seed."),
      turn("cultivation-g2-leaf-next", "What should happen next?", "say water the seed", "Water next.", "Next, water the seed.", "Next, Leaf Deer should give the planted seed some water."),
      turn("cultivation-g2-leaf-order", "Tell the three steps in order.", "sequence soil seed water", "Soil, seed, water.", "First soil, next seed, last water.", "First prepare the soil, next plant the seed, and then add water."),
    ], reward: { name: "Growth Bead", icon: "🌱" },
  }),
  quest({
    id: "cultivation-g2-fire-bird-lanterns", grade: 2, order: 4, title: "Fire Bird and the Lantern Steps", location: "Golden Stair", beastName: "Fire Bird", beastImage: "/assets/cultivation/fire-bird.png",
    opening: "The sign says: Put the red lantern above the blue lantern.", choicePrompt: "Which arrangement follows the sign?",
    choices: [
      { emoji: "🔴", label: "Red Above Blue", response: "The lanterns match the direction on the sign.", correct: true },
      { emoji: "🔵", label: "Blue Above Red", response: "The colors are in the opposite order.", correct: false },
      { emoji: "↔️", label: "Red Beside Blue", response: "Beside does not mean above.", correct: false },
      { emoji: "📦", label: "Both Under a Box", response: "The box hides both lanterns.", correct: false },
    ],
    successLine: "Red is above blue, and the golden stair shines!", targetWords: ["above", "below", "beside", "top", "bottom", "red", "blue", "follow", "direction", "arrange"],
    turns: [
      turn("cultivation-g2-fire-position", "Where is the red lantern?", "say red is above blue", "Above blue.", "Red is above blue.", "The red lantern is above the blue lantern."),
      turn("cultivation-g2-fire-opposite", "Where is the blue lantern?", "say blue is below red", "Below red.", "Blue is below red.", "The blue lantern is below the red lantern."),
      turn("cultivation-g2-fire-follow", "Explain how you followed the direction.", "explain arrangement", "Red on top.", "I put red on top.", "I followed the sign by arranging red above blue."),
    ], reward: { name: "Lantern Star", icon: "🏮" },
  }),
  quest({
    id: "cultivation-g2-stone-cub-cart", grade: 2, order: 5, title: "Stone Cub and the Balanced Cart", location: "Crystal Road", beastName: "Stone Cub", beastImage: "/assets/cultivation/stone-cub.png",
    opening: "The cart is too heavy. A small basket and a large rock are inside.", choicePrompt: "What should Stone Cub remove to make the cart much lighter?",
    choices: [
      { emoji: "🪨", label: "Large Rock", response: "Removing the heaviest item makes the cart lighter.", correct: true },
      { emoji: "🧺", label: "Small Basket", response: "The large rock would still make the cart heavy.", correct: false },
      { emoji: "🪶", label: "Tiny Feather", response: "The feather weighs almost nothing.", correct: false },
      { emoji: "🍃", label: "Dry Leaf", response: "The dry leaf is already very light.", correct: false },
    ],
    successLine: "The cart is lighter and ready to roll!", targetWords: ["heavier", "lighter", "balance", "count", "carry", "cart", "weight", "enough", "more", "less"],
    turns: [
      turn("cultivation-g2-stone-compare", "Compare the rock and the basket.", "say rock is heavier", "Rock is heavier.", "The rock is heavier than the basket.", "The large rock weighs more than the small basket."),
      turn("cultivation-g2-stone-change", "Describe the cart after removing the rock.", "say cart is lighter", "Cart is lighter.", "The cart is much lighter now.", "The cart carries less weight after Stone Cub removes the rock."),
      turn("cultivation-g2-stone-reason", "Explain why the cart can roll now.", "explain less weight", "Less weight.", "It has less weight now.", "The cart can roll because it carries less weight and is balanced."),
    ], reward: { name: "Balance Coin", icon: "⚖️" },
  }),
  quest({
    id: "cultivation-g3-cloud-fox-tracks", grade: 3, order: 1, title: "Cloud Fox and the Fresh Tracks", location: "Mist Valley", beastName: "Cloud Fox", beastImage: "/assets/cultivation/cloud-fox.png",
    opening: "Fresh wet footprints lead from the river toward a warm cave.", choicePrompt: "Which clue gives the best place to search for the missing cub?",
    choices: [
      { emoji: "🐾", label: "Follow Fresh Tracks", response: "The fresh tracks are strong evidence leading toward the cave.", correct: true },
      { emoji: "☁️", label: "Watch an Old Cloud", response: "The old cloud does not show where the cub walked.", correct: false },
      { emoji: "🍂", label: "Count Dry Leaves", response: "Dry leaves are not connected to the cub.", correct: false },
      { emoji: "⭐", label: "Wait for Night", response: "Waiting does not use the useful clue.", correct: false },
    ],
    successLine: "The fresh trail leads safely to the cave!", targetWords: ["clue", "footprints", "evidence", "infer", "follow", "fresh", "trail", "likely", "search", "shelter"],
    turns: [
      turn("cultivation-g3-cloud-evidence", "What evidence shows where the cub went?", "identify fresh footprints", "Fresh footprints.", "The fresh footprints are evidence.", "The fresh wet footprints show that the cub walked toward the cave."),
      turn("cultivation-g3-cloud-infer", "Where is the cub most likely to be?", "infer warm cave", "In the cave.", "The cub is likely in the cave.", "I infer that the cub is in the warm cave because the tracks lead there."),
      turn("cultivation-g3-cloud-plan", "Explain the safest search plan.", "follow the fresh tracks toward the cave; accept follow the trail as a meaningful short plan, with a guide or staying together as optional support", "Follow the trail.", "Follow the tracks with your guide.", "They should follow the fresh trail together and check the warm shelter."),
    ], reward: { name: "Clue Compass", icon: "🧭" },
  }),
  quest({
    id: "cultivation-g3-moon-bunny-shade", grade: 3, order: 2, title: "Moon Bunny and the Wilted Flowers", location: "Moon Garden", beastName: "Moon Bunny", beastImage: "/assets/cultivation/moon-bunny.png",
    opening: "Flowers in sunlight stand tall, but flowers under the dark cloth are drooping.", choicePrompt: "What change will most likely help the drooping flowers?",
    choices: [
      { emoji: "☀️", label: "Remove the Dark Cloth", response: "The flowers can receive sunlight again.", correct: true },
      { emoji: "⬛", label: "Add Another Cloth", response: "More shade would block more sunlight.", correct: false },
      { emoji: "📦", label: "Put Them in a Box", response: "A box would block the light.", correct: false },
      { emoji: "🌙", label: "Wait Only at Night", response: "The flowers need sunlight during the day.", correct: false },
    ],
    successLine: "Sunlight reaches the flowers, and they rise again!", targetWords: ["observe", "cause", "effect", "shade", "sunlight", "healthy", "wilt", "change", "explain", "notice"],
    turns: [
      turn("cultivation-g3-moon-observe", "What difference did Moon Bunny observe?", "contrast tall sun flowers and wilted shade flowers; accept a short clear comparison", "Sun flowers are tall; shade flowers droop.", "Sun flowers are tall; shade flowers droop.", "Moon Bunny noticed that flowers in sunlight were healthy while shaded flowers wilted."),
      turn("cultivation-g3-moon-cause", "What caused the flowers to droop?", "identify cloth blocking sunlight", "No sunlight.", "The cloth blocked the sunlight.", "The flowers drooped because the dark cloth blocked their sunlight."),
      turn("cultivation-g3-moon-effect", "Predict what will happen after removing the cloth.", "predict flowers recover", "They will grow.", "The flowers will stand taller.", "After sunlight returns, the flowers will likely become healthier and stand tall."),
    ], reward: { name: "Sun Bloom", icon: "🌼" },
  }),
  quest({
    id: "cultivation-g3-leaf-deer-stream", grade: 3, order: 3, title: "Leaf Deer and the Muddy Stream", location: "Green Riverbank", beastName: "Leaf Deer", beastImage: "/assets/cultivation/leaf-deer.png",
    opening: "After heavy rain, loose soil slides from the bare bank into the clear stream.", choicePrompt: "Which solution will help keep soil out of the stream next time?",
    choices: [
      { emoji: "🌿", label: "Plant Deep Roots", response: "Roots hold the riverbank soil in place.", correct: true },
      { emoji: "🪓", label: "Remove More Plants", response: "Fewer roots would leave more loose soil.", correct: false },
      { emoji: "🪣", label: "Pour in More Mud", response: "More mud would make the stream dirtier.", correct: false },
      { emoji: "🧹", label: "Sweep During Rain", response: "Sweeping in heavy rain is not safe or lasting.", correct: false },
    ],
    successLine: "Strong roots protect the bank and the stream!", targetWords: ["stream", "soil", "roots", "protect", "flow", "muddy", "prevent", "solution", "bank", "rain"],
    turns: [
      turn("cultivation-g3-leaf-cause", "Why did the stream become muddy?", "explain rain moved loose soil", "Soil fell in.", "Rain moved soil into the stream.", "The stream became muddy because heavy rain washed loose soil from the bare bank."),
      turn("cultivation-g3-leaf-solution", "Explain how roots solve the problem.", "explain roots hold soil", "Roots hold soil.", "Roots keep soil on the bank.", "Deep roots hold the soil in place and prevent it from entering the stream."),
      turn("cultivation-g3-leaf-result", "Predict the result after new plants grow.", "predict clearer stream", "Clearer water.", "The stream will be clearer.", "When roots protect the bank, less mud will flow into the stream."),
    ], reward: { name: "River Root", icon: "🌿" },
  }),
  quest({
    id: "cultivation-g3-fire-bird-pattern", grade: 3, order: 4, title: "Fire Bird and the Lantern Code", location: "Pattern Hall", beastName: "Fire Bird", beastImage: "/assets/cultivation/fire-bird.png",
    opening: "The lantern code repeats: red, gold, red, gold, red. We are planning the next lights.",
    choicePrompt: "Which lantern comes next in the repeating pattern?",
    choices: [
      { emoji: "🟡", label: "Gold Lantern", response: "Gold correctly continues the repeating pattern.", correct: true },
      { emoji: "🔴", label: "Red Lantern", response: "Two red lanterns would break the pattern.", correct: false },
      { emoji: "🔵", label: "Blue Lantern", response: "Blue is not part of this pattern.", correct: false },
      { emoji: "⚫", label: "Black Lantern", response: "Black is not part of this pattern.", correct: false },
    ],
    successLine: "The gold lantern completes the code!", targetWords: ["pattern", "predict", "repeat", "sequence", "next", "alternate", "code", "continue", "notice", "explain"],
    turns: [
      turn("cultivation-g3-fire-notice", "Our starting row is red, gold, red, gold, red. Describe its pattern.", "describe alternating red and gold", "Red, gold.", "Red and gold repeat.", "The sequence alternates between red and gold lanterns."),
      turn("cultivation-g3-fire-predict", "Our starting row ends in red: red, gold, red, gold, red. Which color would we add next, and why?", "predict gold based on the repeating red-gold pattern; accept gold follows red as a short answer with its reason", "Gold follows red.", "Gold comes next because it repeats.", "I predict gold because every red lantern is followed by a gold lantern."),
      turn("cultivation-g3-fire-extend", "Before adding anything, plan two lights after this row: red, gold, red, gold, red. What colors should we add?", "say gold then red", "Gold, red.", "Next are gold and red.", "The next two lanterns should be gold, then red."),
    ], reward: { name: "Pattern Flame", icon: "🔆" },
  }),
  quest({
    id: "cultivation-g3-stone-cub-bridge", grade: 3, order: 5, title: "Stone Cub and the Bridge Plan", location: "High Gorge", beastName: "Stone Cub", beastImage: "/assets/cultivation/stone-cub.png",
    opening: "The cart can carry only light material, and the bridge must bend safely in strong wind.", choicePrompt: "Which material best meets both needs?",
    choices: [
      { emoji: "🎋", label: "Strong Bamboo", response: "Bamboo is light enough to carry and flexible in wind.", correct: true },
      { emoji: "🪨", label: "Heavy Stone", response: "Stone is strong but too heavy for the cart.", correct: false },
      { emoji: "🧊", label: "Thin Ice", response: "Ice may crack and melt.", correct: false },
      { emoji: "📄", label: "Paper Sheets", response: "Paper is light but not sturdy enough for a bridge.", correct: false },
    ],
    successLine: "The bamboo bridge is light, strong, and flexible!", targetWords: ["material", "design", "flexible", "sturdy", "test", "solve", "option", "decide", "reason", "tradeoff"],
    turns: [
      turn("cultivation-g3-stone-needs", "What two needs must the bridge material meet?", "identify light and flexible", "Light and flexible.", "It must be light and flexible.", "The material must be light enough to carry and flexible in strong wind."),
      turn("cultivation-g3-stone-decide", "Choose the best material and give evidence.", "choose bamboo with a stated useful property such as light or flexible; accept one property as evidence without requiring every property", "Bamboo is light and flexible.", "Bamboo is light and flexible.", "Strong bamboo is the best option because it is both light and flexible."),
      turn("cultivation-g3-stone-tradeoff", "Explain why heavy stone is not the best choice.", "explain strength versus weight", "Stone is too heavy.", "Stone is strong but too heavy.", "Although stone is sturdy, its heavy weight does not meet the cart limit."),
    ], reward: { name: "Builder Rune", icon: "🎋" },
  }),
];
