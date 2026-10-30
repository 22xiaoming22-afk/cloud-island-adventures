import type { CultivationQuest, CultivationWordClue } from "./cultivationContent";

// Short, concrete first-grade scenes. Each quest has a different new friend.
const stories = [
  {
    slug: "honey-bee", name: "Honey Bee", place: "Honey Garden", title: "The Sticky Wing", icon: "🐝",
    opening: "A drop of honey is stuck on my wing. My wing feels sticky. A soft wet cloth is beside me.",
    question: "How can we clean the sticky wing?",
    choices: [
      ["🍯", "Add more honey", "More honey makes the wing stickier.", false],
      ["🧽", "Wipe gently with the wet cloth", "The wet cloth can gently clean off the honey.", true],
      ["🌱", "Cover the wing with dry seeds", "Seeds stick to the honey instead of cleaning it.", false],
      ["🎀", "Tie the two wings together", "Tied wings cannot move freely.", false],
    ],
    turns: [
      ["What is stuck on my wing?", "identify honey on wing", "Honey.", "Honey is stuck on your wing."],
      ["How should we use the soft wet cloth?", "gently wipe honey from wing", "Wipe gently.", "Gently wipe the honey off your wing."],
      ["My wing is clean and moves again! Can I fly now?", "yes wing clean and moves can fly", "Yes, you can.", "Yes, your wing can move, so you can fly."],
    ],
    words: ["honey", "wing", "sticky", "soft", "wet", "cloth", "wipe", "fly"],
    clue: { word: "sticky", emoji: "🍯", meaning: "Something sticky holds onto things that touch it." },
    success: "My wing is clean. I can fly to the flowers!", reward: "Honey Blossom Bead",
  },
  {
    slug: "acorn-mouse", name: "Acorn Mouse", place: "Acorn Nook", title: "The Missing Button", icon: "🌰",
    opening: "One button fell off my coat. It is round and brown. I see a brown button and a long green leaf on the mat.",
    question: "What should we do with the loose button?",
    choices: [
      ["🍃", "Hide it under a pile of leaves", "Then it would be hard to find again.", false],
      ["🌬️", "Push it into the wind", "It could roll away and get lost again.", false],
      ["🟤", "Save it for fixing the coat", "Keeping it safe lets us put it back later.", true],
      ["🪨", "Drop it between the floor stones", "It might get stuck where we cannot reach it.", false],
    ],
    turns: [
      ["What color is my missing button?", "brown", "Brown.", "Your missing button is brown."],
      ["Where do you see the matching button?", "on mat", "On the mat.", "The button is on the mat."],
      ["We found it! Shall I keep it in my pocket or drop it on the floor?", "keep button in pocket", "In your pocket.", "Keep the button in your pocket."],
    ],
    words: ["button", "coat", "round", "brown", "leaf", "mat", "match", "pocket"],
    clue: { word: "match", emoji: "🟤", meaning: "Things that match have the same color, shape, or pattern." },
    success: "My button is safe in my pocket until we fix my coat!", reward: "Acorn Button Charm",
  },
  {
    slug: "fern-gecko", name: "Fern Gecko", place: "Fern Porch", title: "The Wet Seat", icon: "🌿",
    opening: "Rain left water on my little seat. I want to sit down. A dry towel hangs by the door.",
    question: "What can make the seat dry?",
    choices: [
      ["🧻", "Wipe it with the dry towel", "The towel soaks up the water.", true],
      ["💧", "Pour more water on it", "That makes the seat wetter.", false],
      ["🪣", "Put the towel in a bucket", "The towel cannot dry the seat from the bucket.", false],
      ["🌧️", "Move the seat into the rain", "Rain puts more water on the seat.", false],
    ],
    turns: [
      ["Is my seat wet or dry?", "seat wet", "Wet.", "Your seat is wet."],
      ["What can we use to wipe up the water?", "dry towel", "The dry towel.", "Use the dry towel to wipe the seat."],
      ["The seat is dry now. What can I do?", "sit down on dry seat", "Sit down.", "You can sit on the dry seat."],
    ],
    words: ["rain", "water", "seat", "wet", "dry", "towel", "wipe", "sit"],
    clue: { word: "towel", emoji: "🧻", meaning: "A towel is a cloth that soaks up water." },
    success: "A dry seat! Now I can sit and rest.", reward: "Fern Rest Leaf",
  },
  {
    slug: "coral-crab", name: "Coral Crab", place: "Coral Beach", title: "The Empty Pail", icon: "🦀",
    opening: "I want to make a sand cake. My pail is empty. Soft sand is all around me.",
    question: "What should go into the pail first?",
    choices: [
      ["🪶", "A few light feathers", "Feathers will not make a sand cake.", false],
      ["🍃", "A handful of dry leaves", "Leaves are not the sand we need.", false],
      ["🌊", "Only water from the sea", "Water alone cannot make a sand cake.", false],
      ["🏖️", "Some soft sand from the beach", "The pail needs sand for a sand cake.", true],
    ],
    turns: [
      ["Is my pail full or empty?", "pail empty", "Empty.", "Your pail is empty."],
      ["What should we put in it for a sand cake?", "put sand in pail", "Sand.", "Put soft sand into the pail."],
      ["The pail is full of sand now. Should we add more or stop?", "stop because pail full", "Stop.", "Stop adding sand because the pail is full."],
    ],
    words: ["sand", "cake", "pail", "empty", "full", "soft", "fill", "stop"],
    clue: { word: "empty", emoji: "🪣", meaning: "Something empty has nothing inside it." },
    success: "My pail is full and ready to make a sand cake!", reward: "Coral Sand-Cake Token",
  },
] as const;

export const CULTIVATION_LITTLE_FRIEND_QUESTS: CultivationQuest[] = stories.map((s, i) => {
  const id = `cultivation-g1-${s.slug}-little-help`;
  return {
    id, grade: 1, order: 30 + i, beastName: s.name, title: `${s.name} and ${s.title}`, location: s.place,
    beastImage: `/assets/cultivation/${s.slug}-v1.png`, guideName: "Your guide", guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: s.opening, choicePrompt: s.question,
    choices: s.choices.map(([emoji, label, response, correct]) => ({ emoji, label, response, correct })),
    turns: s.turns.map(([prompt, goal, short, full], index) => ({ id: `${id}-turn-${index + 1}`, prompt, goal, hints: { 1: short, 2: full, 3: full } })),
    targetWords: [...s.words], successLine: s.success, reward: { name: s.reward, icon: s.icon },
  };
});

export const CULTIVATION_LITTLE_FRIEND_CLUES: Record<string, CultivationWordClue> = Object.fromEntries(
  stories.map(s => [`cultivation-g1-${s.slug}-little-help`, s.clue]),
);
