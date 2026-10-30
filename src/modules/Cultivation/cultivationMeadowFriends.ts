import type { CultivationQuest, CultivationWordClue } from "./cultivationContent";

// Each first-grade story introduces one new friend. IDs remain stable for saves.
const stories = [
  {
    slug: "mint-koala", name: "Mint Koala", place: "Mint Grove", title: "The Windy Picnic", icon: "🐨",
    opening: "The wind keeps lifting my picnic cloth. Four smooth stones are beside me.",
    question: "How can we keep the cloth down?",
    choices: [["🪨", "Put stones on the corners", "The stones hold the corners down.", true], ["🪶", "Put light feathers on it", "The wind can lift the feathers too.", false], ["🌬️", "Blow on the cloth", "Blowing makes the cloth move more.", false], ["🧺", "Put the cloth away", "Then we have no cloth for our picnic.", false]],
    turns: [["What keeps lifting my cloth?", "wind lifts cloth", "The wind.", "The wind keeps lifting your cloth."], ["Where should we put the stones?", "put stones on corners of cloth", "On the corners.", "Put the stones on the corners."], ["The cloth stays down now. Can we have our picnic?", "yes picnic cloth stays down", "Yes, we can.", "Yes! The cloth stays down now."]],
    words: ["wind", "cloth", "stone", "corner", "hold", "down", "picnic"], clue: { word: "corner", emoji: "🔲", meaning: "A corner is where two edges meet." },
    success: "My cloth stays down. Our picnic is ready!", reward: "Mint Picnic Stone",
  },
  {
    slug: "peach-piglet", name: "Peach Piglet", place: "Peach Porch", title: "The Rolling Apple", icon: "🐷",
    opening: "My round apple keeps rolling off a flat plate. There is an empty bowl on the table.",
    question: "What will keep the apple from rolling away?",
    choices: [["🍽️", "Tilt the flat plate", "The apple will roll off faster.", false], ["🥣", "Put it in the bowl", "The sides of the bowl keep it inside.", true], ["🫳", "Push it across the table", "That makes it roll farther.", false], ["🪑", "Put it on a sloping seat", "It can roll down the slope.", false]],
    turns: [["What fruit keeps rolling away?", "apple rolling", "An apple.", "Your apple keeps rolling away."], ["Where can we put it to keep it safe?", "put apple in bowl", "In the bowl.", "Put your apple in the bowl."], ["The apple is in the bowl. Is it still rolling off the table?", "no apple stays in bowl", "No.", "No. It stays in the bowl."]],
    words: ["apple", "round", "roll", "plate", "bowl", "table", "inside"], clue: { word: "roll", emoji: "🍎", meaning: "To roll is to move by turning over and over." },
    success: "My apple stays in the bowl. Thank you!", reward: "Peach Apple Bead",
  },
  {
    slug: "willow-pony", name: "Willow Pony", place: "Willow Meadow", title: "The Heavy Cart", icon: "🐴",
    opening: "My cart has too many boxes. It is too heavy to pull. A dry shelf is beside us.",
    question: "How can we make the cart lighter?",
    choices: [["📦", "Add three more boxes", "More boxes make it heavier.", false], ["🪨", "Put rocks in the cart", "Rocks add more weight.", false], ["🗄️", "Move some boxes to the shelf", "Fewer boxes make the cart easier to pull.", true], ["🎨", "Paint the wheels green", "Paint does not take away the weight.", false]],
    turns: [["Is my full cart light or heavy?", "cart heavy", "Heavy.", "Your cart is heavy."], ["Where can we leave some boxes?", "leave boxes on dry shelf", "On the shelf.", "Leave some boxes on the dry shelf."], ["We took some boxes out. Is the cart easier or harder to pull?", "easier with fewer boxes", "Easier.", "It is easier to pull now."]],
    words: ["cart", "box", "heavy", "light", "pull", "shelf", "fewer"], clue: { word: "heavy", emoji: "📦", meaning: "Something heavy is hard to lift or carry." },
    success: "The lighter cart can move. Let's go!", reward: "Willow Cart Bell",
  },
  {
    slug: "pebble-penguin", name: "Pebble Penguin", place: "Pebble Shore", title: "The Lost Red Mitten", icon: "🐧",
    opening: "I lost one red mitten. My other mitten is red. A red mitten and a blue sock are on the bench.",
    question: "Which one makes a pair with my mitten?",
    choices: [["🧦", "The blue sock", "A sock is not the matching red mitten.", false], ["🍃", "A green leaf", "A leaf cannot make a pair of mittens.", false], ["🪨", "A gray stone", "The stone is not a mitten.", false], ["🧤", "The red mitten", "Now both mittens match.", true]],
    turns: [["What color is my missing mitten?", "red mitten", "Red.", "Your missing mitten is red."], ["Where is the red mitten?", "on bench", "On the bench.", "The red mitten is on the bench."], ["We found it! How many mittens are in my pair?", "two mittens", "Two.", "There are two mittens in your pair."]],
    words: ["red", "mitten", "pair", "blue", "sock", "bench", "two"], clue: { word: "pair", emoji: "🧤", meaning: "A pair is two things that go together." },
    success: "Two red mittens! My pair is together again.", reward: "Pebble Pair Token",
  },
  {
    slug: "apricot-monkey", name: "Apricot Monkey", place: "Apricot Grove", title: "The Open Lunch Box", icon: "🐒",
    opening: "My lunch box is open. I need to carry it home. Its lid is right beside it.",
    question: "What should we do before carrying lunch?",
    choices: [["📥", "Put on the lid", "The closed lid keeps the food inside.", true], ["🙃", "Turn the open box upside down", "The food will fall out.", false], ["🫨", "Shake the open box", "The food may spill out.", false], ["🍽️", "Put the food on the path", "The path is not a clean place for lunch.", false]],
    turns: [["Is my lunch box open or closed?", "lunch box open", "Open.", "Your lunch box is open."], ["What goes on top of the box?", "lid on top of box", "The lid.", "Put the lid on top of the box."], ["The lid is closed. Can the food fall out easily now?", "no closed lid keeps food inside", "No.", "No. The lid keeps the food inside."]],
    words: ["lunch", "box", "open", "closed", "lid", "carry", "inside"], clue: { word: "lid", emoji: "📦", meaning: "A lid is a cover for the top of a box or pot." },
    success: "The lid is closed. I can carry my lunch home!", reward: "Apricot Lunch Charm",
  },
  {
    slug: "rose-flamingo", name: "Rose Flamingo", place: "Rose Lagoon", title: "The Wet Nest", icon: "🦩",
    opening: "Rain made the grass in my nest wet. There is dry grass under the porch.",
    question: "How can we give the nest a dry lining?",
    choices: [["💧", "Pour water into the nest", "More water makes it wetter.", false], ["🌾", "Replace wet grass with dry grass", "The dry grass makes a dry lining.", true], ["🌧️", "Put the nest in the rain", "Rain adds more water.", false], ["🧊", "Fill the nest with ice", "The ice will melt into water.", false]],
    turns: [["How does the grass in my nest feel?", "grass wet", "Wet.", "The grass feels wet."], ["Where can we find dry grass?", "dry grass under porch", "Under the porch.", "There is dry grass under the porch."], ["We put dry grass in the nest. Is it ready for a rest?", "yes dry nest ready rest", "Yes.", "Yes. The nest is dry now."]],
    words: ["rain", "grass", "nest", "wet", "dry", "under", "porch", "rest"], clue: { word: "nest", emoji: "🪹", meaning: "A nest is a place a bird makes for its eggs or young." },
    success: "My nest has dry grass. I can rest here!", reward: "Rose Nest Ribbon",
  },
] as const;

export const CULTIVATION_MEADOW_FRIEND_QUESTS: CultivationQuest[] = stories.map((s, i) => {
  const id = `cultivation-g1-${s.slug}-meadow-help`;
  return {
    id, grade: 1, order: 34 + i, beastName: s.name, title: `${s.name} and ${s.title}`, location: s.place,
    beastImage: `/assets/cultivation/${s.slug}-v1.png`, guideName: "Your guide", guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: s.opening, choicePrompt: s.question,
    choices: s.choices.map(([emoji, label, response, correct]) => ({ emoji, label, response, correct })),
    turns: s.turns.map(([prompt, goal, short, full], index) => ({ id: `${id}-turn-${index + 1}`, prompt, goal, hints: { 1: short, 2: full, 3: full } })),
    targetWords: [...s.words], successLine: s.success, reward: { name: s.reward, icon: s.icon },
  };
});

export const CULTIVATION_MEADOW_FRIEND_CLUES: Record<string, CultivationWordClue> = Object.fromEntries(
  stories.map(s => [`cultivation-g1-${s.slug}-meadow-help`, s.clue]),
);
