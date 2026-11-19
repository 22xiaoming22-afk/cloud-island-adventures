import { CULTIVATION_ADVANCED_QUESTS } from "@/modules/Cultivation/cultivationAdvancedContent";
import { CULTIVATION_DAILY_QUESTS } from "@/modules/Cultivation/cultivationDailyQuests";
import { CULTIVATION_EXPANSION_QUESTS } from "@/modules/Cultivation/cultivationExpansionContent";
import { CULTIVATION_GRADE_ONE_EXTRA_QUESTS } from "@/modules/Cultivation/cultivationGradeOneExtraQuests";
import { CULTIVATION_NEW_FRIEND_QUESTS } from "./cultivationNewFriends";
import { CULTIVATION_GARDEN_FRIEND_QUESTS, CULTIVATION_GARDEN_WORD_CLUES } from "./cultivationGardenFriends";
import { CULTIVATION_LITTLE_FRIEND_QUESTS, CULTIVATION_LITTLE_FRIEND_CLUES } from "./cultivationLittleFriends";
import { CULTIVATION_MEADOW_FRIEND_QUESTS, CULTIVATION_MEADOW_FRIEND_CLUES } from "./cultivationMeadowFriends";
import { CULTIVATION_EVERYDAY_ACTION_QUESTS, CULTIVATION_EVERYDAY_ACTION_CLUES } from "./cultivationEverydayActions";

export type CultivationDifficulty = 1 | 2 | 3;
export type CultivationGrade = 1 | 2 | 3;

export type CultivationTurn = {
  id: string;
  prompt: string;
  goal: string;
  hints: Record<CultivationDifficulty, string>;
  beginnerChoices?: readonly [string,string];
};

export type CultivationChoice = {
  emoji: string;
  label: string;
  response: string;
  correct: boolean;
};

export type CultivationQuest = {
  id: string;
  grade: CultivationGrade;
  order: number;
  title: string;
  location: string;
  beastName: string;
  beastImage: string;
  guideName: string;
  guideImage: string;
  opening: string;
  // Speaking may begin at a later authored step; keep the original choice
  // scene separate from that step's already-recorded introduction.
  speakingOpening?: string;
  choicePrompt: string;
  choices: CultivationChoice[];
  successLine: string;
  targetWords: string[];
  turns: CultivationTurn[];
  reward: { name: string; icon: string };
};

const turn = (id: string, prompt: string, goal: string, easy: string, normal: string, hard: string): CultivationTurn => ({
  id,
  prompt,
  goal,
  hints: { 1: easy, 2: normal, 3: hard },
});

const CULTIVATION_GRADE_ONE_QUESTS: CultivationQuest[] = [
  {
    id: "cultivation-cloud-fox-water",
    grade: 1,
    order: 1,
    title: "Cloud Fox and the Dry Spring",
    location: "Cloud Gate",
    beastName: "Cloud Fox",
    beastImage: "/assets/cultivation/cloud-fox.png",
    guideName: "Your guide",
    guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: "The spring is dry. I am thirsty.",
    choicePrompt: "What should you bring to help Cloud Fox?",
    choices: [
      { emoji: "💧", label: "Water Flask", response: "Cool water! The spring can shine again.", correct: true },
      { emoji: "🔥", label: "Fire Stone", response: "That is too hot. Cloud Fox still needs a drink.", correct: false },
      { emoji: "🍰", label: "Sweet Cake", response: "It smells nice, but Cloud Fox is still thirsty.", correct: false },
      { emoji: "🌬️", label: "Wind Fan", response: "The breeze is cool, but it is not water.", correct: false },
    ],
    successLine: "Thank you! The cool water helps me.",
    targetWords: ["cloud", "fox", "water", "thirsty", "help", "drink", "spring", "dry", "cool", "give"],
    turns: [
      turn("cultivation-cloud-fox-ask", "Cloud Fox looks tired. Ask if it is thirsty.", "ask whether Cloud Fox is thirsty", "Thirsty?", "Are you thirsty?", "Cloud Fox, are you thirsty?"),
      turn("cultivation-cloud-fox-offer", "Cloud Fox says yes. Offer some water.", "offer water to Cloud Fox", "Water for you.", "I can give you water.", "I can give you a flask of cool water."),
      turn("cultivation-cloud-fox-explain", "The spring shines again. Tell Cloud Fox why water helps.", "explain that water helps a thirsty friend or gives the needed drink; accept a short meaningful benefit", "Water helps thirsty friends.", "Water helps when you are thirsty.", "Cool water helps you feel better when you are thirsty."),
    ],
    reward: { name: "Water Jade", icon: "💎" },
  },
  {
    id: "cultivation-moon-bunny-lantern",
    grade: 1,
    order: 2,
    title: "Moon Bunny and the Dark Path",
    location: "Moon Meadow",
    beastName: "Moon Bunny",
    beastImage: "/assets/cultivation/moon-bunny.png",
    guideName: "Your guide",
    guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: "The path is dark. I cannot see the bridge.",
    choicePrompt: "What should you bring to help Moon Bunny see?",
    choices: [
      { emoji: "🏮", label: "Bright Lantern", response: "The lantern lights the safe path!", correct: true },
      { emoji: "⬛", label: "Black Cloth", response: "The cloth makes the path harder to see.", correct: false },
      { emoji: "📦", label: "Closed Box", response: "The box does not make any light.", correct: false },
      { emoji: "😴", label: "Sleep Mask", response: "The mask covers Moon Bunny's eyes.", correct: false },
    ],
    successLine: "I can see the bridge now!",
    targetWords: ["moon", "bunny", "dark", "light", "lantern", "see", "path", "bridge", "safe", "bright"],
    turns: [
      turn("cultivation-moon-bunny-dark", "Moon Bunny looks worried. Describe the path.", "say that the path is dark", "Dark path.", "The path is dark.", "The mountain path is dark, so Moon Bunny cannot see."),
      turn("cultivation-moon-bunny-offer", "Offer the bright lantern to Moon Bunny.", "offer a lantern", "Lantern for you.", "I can give you a lantern.", "Moon Bunny, you can use my bright lantern."),
      turn("cultivation-moon-bunny-reason", "The bridge is safe now. Explain how light helps.", "explain that light helps you see", "Light helps us see.", "Light helps us see.", "The lantern gives us light so we can see the bridge."),
    ],
    reward: { name: "Moon Pearl", icon: "🌙" },
  },
  {
    id: "cultivation-leaf-deer-rain",
    grade: 1,
    order: 3,
    title: "Leaf Deer and the Rainy Nest",
    location: "Bamboo Valley",
    beastName: "Leaf Deer",
    beastImage: "/assets/cultivation/leaf-deer.png",
    guideName: "Your guide",
    guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: "Rain is falling on the little bird's nest.",
    choicePrompt: "What can Leaf Deer use to keep the nest dry?",
    choices: [
      { emoji: "🍃", label: "Big Leaf", response: "The big leaf makes a green roof!", correct: true },
      { emoji: "🪣", label: "Water Bucket", response: "More water will make the nest wetter.", correct: false },
      { emoji: "🧽", label: "Wet Sponge", response: "The wet sponge cannot keep the nest dry.", correct: false },
      { emoji: "🕳️", label: "Mud Puddle", response: "The puddle is wet and far below the nest.", correct: false },
    ],
    successLine: "The baby bird is warm and dry!",
    targetWords: ["leaf", "deer", "rain", "nest", "wet", "dry", "bird", "big", "warm", "cover"],
    turns: [
      turn("cultivation-leaf-deer-weather", "Leaf Deer hears raindrops. Describe the weather.", "say that it is raining", "Rain.", "It is raining.", "Rain is falling in the bamboo valley."),
      turn("cultivation-leaf-deer-help", "Tell Leaf Deer how the big leaf can help.", "say the leaf keeps the nest dry", "Leaf keeps it dry.", "The leaf keeps the nest dry.", "The big leaf can cover the nest and keep it dry."),
      turn("cultivation-leaf-deer-create", "The leaf kept the nest dry. Tell the little bird that its nest is safe now.", "reassure the bird that its nest is safe and dry", "Safe nest.", "Your nest is safe.", "Little bird, your nest is warm, dry, and safe now."),
    ],
    reward: { name: "Leaf Charm", icon: "🍃" },
  },
  {
    id: "cultivation-fire-bird-sunstone",
    grade: 1,
    order: 4,
    title: "Fire Bird and the Lost Glow",
    location: "Lantern Peak",
    beastName: "Fire Bird",
    beastImage: "/assets/cultivation/fire-bird.png",
    guideName: "Your guide",
    guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: "My warm glow is small. I feel cold.",
    choicePrompt: "What should you bring to keep Fire Bird warm and safe?",
    choices: [
      { emoji: "☀️", label: "Warm Sunstone", response: "The sunstone brings back a gentle glow!", correct: true },
      { emoji: "🧊", label: "Ice Bowl", response: "The ice makes Fire Bird colder.", correct: false },
      { emoji: "💦", label: "Water Bucket", response: "The water cannot warm Fire Bird.", correct: false },
      { emoji: "🧺", label: "Wet Towel", response: "The wet towel feels cold.", correct: false },
    ],
    successLine: "My warm golden glow is back!",
    targetWords: ["fire", "bird", "warm", "cold", "glow", "sun", "small", "feel", "golden", "share"],
    turns: [
      turn("cultivation-fire-bird-feeling", "Fire Bird is shivering. Ask if it feels cold.", "ask whether Fire Bird is cold", "Cold?", "Are you cold?", "Fire Bird, are you feeling cold?"),
      turn("cultivation-fire-bird-offer", "Offer the warm sunstone to Fire Bird.", "offer the sunstone", "Sunstone for you.", "I can give you the sunstone.", "I can share this warm sunstone with you."),
      turn("cultivation-fire-bird-change", "Fire Bird glows again. Describe what changed.", "describe Fire Bird as warm now or contrast cold before with warm now; accept warm now without requiring both states", "Warm now.", "Fire Bird is warm now.", "Fire Bird was cold, but the golden glow is warm now."),
    ],
    reward: { name: "Sun Feather", icon: "🪶" },
  },
  {
    id: "cultivation-stone-cub-teamwork",
    grade: 1,
    order: 5,
    title: "Stone Cub and the Heavy Gate",
    location: "Crystal Cave",
    beastName: "Stone Cub",
    beastImage: "/assets/cultivation/stone-cub.png",
    guideName: "Your guide",
    guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: "This gate is too heavy for me to move alone.",
    choicePrompt: "What is the safest way for Stone Cub to move the gate?",
    choices: [
      { emoji: "🤝", label: "Call a Friend", response: "Together, they can move the gate safely!", correct: true },
      { emoji: "💪", label: "Push Alone", response: "The gate is too heavy to push alone.", correct: false },
      { emoji: "😴", label: "Take a Nap", response: "Rest is nice, but the gate is still closed.", correct: false },
      { emoji: "🚶", label: "Walk Away", response: "Stone Cub still needs help at the gate.", correct: false },
    ],
    successLine: "We moved the heavy gate together!",
    targetWords: ["stone", "cub", "heavy", "help", "friend", "together", "gate", "move", "push", "alone"],
    turns: [
      turn("cultivation-stone-cub-request", "Your friend needs help. Ask your guide for help.", "ask for help", "Help, please.", "Can you help me?", "Could you please help me move the gate?"),
      turn("cultivation-stone-cub-plan", "Tell Stone Cub how to work together.", "suggest pushing together", "Push together.", "We can push together.", "We can stand together and push the heavy gate safely."),
      turn("cultivation-stone-cub-reason", "The gate opens. Explain why teamwork helped.", "explain that pushing together adds strength or makes the heavy job easier; accept a short meaningful reason", "Strong together.", "Friends are strong together.", "The gate was heavy, but teamwork made the job easier."),
    ],
    reward: { name: "Friend Ring", icon: "💍" },
  },
];

const CULTIVATION_BASE_QUESTS: CultivationQuest[] = [
  ...CULTIVATION_GRADE_ONE_QUESTS,
  ...CULTIVATION_ADVANCED_QUESTS,
  ...CULTIVATION_EXPANSION_QUESTS,
  ...CULTIVATION_DAILY_QUESTS,
  ...CULTIVATION_GRADE_ONE_EXTRA_QUESTS,
  ...CULTIVATION_NEW_FRIEND_QUESTS,
  ...CULTIVATION_GARDEN_FRIEND_QUESTS,
  ...CULTIVATION_LITTLE_FRIEND_QUESTS,
  ...CULTIVATION_MEADOW_FRIEND_QUESTS,
  ...CULTIVATION_EVERYDAY_ACTION_QUESTS,
];

type NewCompanion = { oldName: string; name: string; image: string; wordMap: Record<string, string> };

const NEW_COMPANIONS: Record<string, NewCompanion> = {
  "cultivation-g1-cloud-fox-ice": { oldName: "Cloud Fox", name: "Mist Otter", image: "/assets/cultivation/mist-otter.png", wordMap: { cloud: "mist", fox: "otter" } },
  "cultivation-g2-cloud-fox-echo": { oldName: "Cloud Fox", name: "Mist Otter", image: "/assets/cultivation/mist-otter.png", wordMap: { cloud: "mist", fox: "otter" } },
  "cultivation-g3-cloud-fox-signal": { oldName: "Cloud Fox", name: "Mist Otter", image: "/assets/cultivation/mist-otter.png", wordMap: { cloud: "mist", fox: "otter" } },
  "cultivation-g1-moon-bunny-bell": { oldName: "Moon Bunny", name: "Jade Owl", image: "/assets/cultivation/jade-owl.png", wordMap: { moon: "jade", bunny: "owl" } },
  "cultivation-g2-moon-bunny-tea": { oldName: "Moon Bunny", name: "Jade Owl", image: "/assets/cultivation/jade-owl.png", wordMap: { moon: "jade", bunny: "owl" } },
  "cultivation-g3-moon-bunny-map": { oldName: "Moon Bunny", name: "Jade Owl", image: "/assets/cultivation/jade-owl.png", wordMap: { moon: "jade", bunny: "owl" } },
  "cultivation-g1-leaf-deer-hungry": { oldName: "Leaf Deer", name: "Lantern Lynx", image: "/assets/cultivation/lantern-lynx.png", wordMap: { leaf: "lantern", deer: "lynx" } },
  "cultivation-g2-leaf-deer-seeds": { oldName: "Leaf Deer", name: "Lantern Lynx", image: "/assets/cultivation/lantern-lynx.png", wordMap: { leaf: "lantern", deer: "lynx" } },
  "cultivation-g3-leaf-deer-habitat": { oldName: "Leaf Deer", name: "Lantern Lynx", image: "/assets/cultivation/lantern-lynx.png", wordMap: { leaf: "lantern", deer: "lynx" } },
  "cultivation-g1-fire-bird-nest": { oldName: "Fire Bird", name: "River Turtle", image: "/assets/cultivation/river-turtle.png", wordMap: { fire: "river", bird: "turtle" } },
  "cultivation-g2-fire-bird-shadow": { oldName: "Fire Bird", name: "River Turtle", image: "/assets/cultivation/river-turtle.png", wordMap: { fire: "river", bird: "turtle" } },
  "cultivation-g3-fire-bird-test": { oldName: "Fire Bird", name: "River Turtle", image: "/assets/cultivation/river-turtle.png", wordMap: { fire: "river", bird: "turtle" } },
  "cultivation-g1-stone-cub-shelf": { oldName: "Stone Cub", name: "Bamboo Panda", image: "/assets/cultivation/bamboo-panda.png", wordMap: { stone: "bamboo", cub: "panda" } },
  "cultivation-g2-stone-cub-canal": { oldName: "Stone Cub", name: "Bamboo Panda", image: "/assets/cultivation/bamboo-panda.png", wordMap: { stone: "bamboo", cub: "panda" } },
  "cultivation-g3-stone-cub-budget": { oldName: "Stone Cub", name: "Bamboo Panda", image: "/assets/cultivation/bamboo-panda.png", wordMap: { stone: "bamboo", cub: "panda" } },
};

function applyNewCompanion(quest: CultivationQuest): CultivationQuest {
  const companion = NEW_COMPANIONS[quest.id];
  if (!companion) return quest;
  const rename = (text: string) => text.replaceAll(companion.oldName, companion.name);
  return {
    ...quest,
    beastName: companion.name,
    beastImage: companion.image,
    title: rename(quest.title),
    opening: rename(quest.opening),
    choicePrompt: rename(quest.choicePrompt),
    choices: quest.choices.map((choice) => ({ ...choice, label: rename(choice.label), response: rename(choice.response) })),
    successLine: rename(quest.successLine),
    targetWords: quest.targetWords.map((word) => companion.wordMap[word] ?? word),
    turns: quest.turns.map((turn) => ({
      ...turn,
      prompt: rename(turn.prompt),
      goal: rename(turn.goal),
      hints: { 1: rename(turn.hints[1]), 2: rename(turn.hints[2]), 3: rename(turn.hints[3]) },
    })),
  };
}

export const CULTIVATION_QUESTS: CultivationQuest[] = CULTIVATION_BASE_QUESTS.map(applyNewCompanion);

export const CULTIVATION_GRADE_INFO: Record<CultivationGrade, { label: string; title: string; focus: string }> = {
  1: { label: "U.S. Grade 1", title: "Jade Seed", focus: "Everyday words · simple needs · short sentences" },
  2: { label: "U.S. Grade 2", title: "Cloud Path", focus: "Descriptions · sequence · comparison · reasons" },
  3: { label: "U.S. Grade 3", title: "Sky Scholar", focus: "Inference · evidence · cause and effect · solutions" },
};

export function cultivationCoreWords(grade: CultivationGrade) {
  return [...new Set(CULTIVATION_QUESTS.filter((quest) => quest.grade === grade).flatMap((quest) => quest.targetWords))];
}

export type CultivationWordClue = { word: string; emoji: string; meaning: string };

export const CULTIVATION_WORD_CLUES: Record<string, CultivationWordClue> = {
  ...CULTIVATION_MEADOW_FRIEND_CLUES,
  ...CULTIVATION_EVERYDAY_ACTION_CLUES,
  ...CULTIVATION_LITTLE_FRIEND_CLUES,
  ...CULTIVATION_GARDEN_WORD_CLUES,
  "cultivation-g1-moss-raccoon-rescue": { word: "clean", meaning: "Clean means there is no dirt on it.", emoji: "🧼" },
  "cultivation-g1-petal-squirrel-rescue": { word: "torn", meaning: "Something torn has a rip or hole.", emoji: "👜" },
  "cultivation-g1-dew-hedgehog-rescue": { word: "roots", meaning: "Roots take in water under the soil.", emoji: "🌱" },
  "cultivation-g1-rain-dragon-rescue": { word: "block", meaning: "To block is to stop something getting through.", emoji: "🍂" },
  "cultivation-g1-dawn-phoenix-rescue": { word: "rest", meaning: "To rest is to take a quiet break.", emoji: "🪶" },
  "cultivation-g1-jade-qilin-rescue": { word: "hidden", meaning: "Something hidden is hard to see.", emoji: "🌿" },
  "cultivation-cloud-fox-water": { word: "thirsty", emoji: "💧", meaning: "When someone is thirsty, they need a drink." },
  "cultivation-moon-bunny-lantern": { word: "dark", emoji: "🏮", meaning: "A dark place has very little light." },
  "cultivation-leaf-deer-rain": { word: "dry", emoji: "☂️", meaning: "Something dry does not have water on it." },
  "cultivation-fire-bird-sunstone": { word: "cold", emoji: "🥶", meaning: "Someone who is cold needs something warm." },
  "cultivation-stone-cub-teamwork": { word: "heavy", emoji: "🪨", meaning: "Something heavy is hard to lift or push alone." },
  "cultivation-g2-cloud-fox-scroll": { word: "secure", emoji: "📜", meaning: "Something secure is held safely in place." },
  "cultivation-g2-moon-bunny-bridge": { word: "narrow", emoji: "🌉", meaning: "Something narrow is not wide." },
  "cultivation-g2-leaf-deer-seed": { word: "next", emoji: "🌱", meaning: "Next tells what comes after the first step." },
  "cultivation-g2-fire-bird-lanterns": { word: "above", emoji: "⬆️", meaning: "Above means higher than something else." },
  "cultivation-g2-stone-cub-cart": { word: "lighter", emoji: "🪶", meaning: "Something lighter weighs less and is easier to carry." },
  "cultivation-g3-cloud-fox-tracks": { word: "clue", emoji: "🔎", meaning: "A clue is a detail that helps you find an answer." },
  "cultivation-g3-moon-bunny-shade": { word: "wilt", emoji: "🥀", meaning: "Plants wilt when they droop and are not healthy." },
  "cultivation-g3-leaf-deer-stream": { word: "protect", emoji: "🛡️", meaning: "To protect something is to keep it safe." },
  "cultivation-g3-fire-bird-pattern": { word: "pattern", emoji: "🔴", meaning: "A pattern repeats in a way you can notice." },
  "cultivation-g3-stone-cub-bridge": { word: "flexible", emoji: "🎋", meaning: "Something flexible can bend without breaking." },
  "cultivation-g1-cloud-fox-ice": { word: "frozen", emoji: "🧊", meaning: "Frozen water is cold, hard ice." },
  "cultivation-g1-moon-bunny-bell": { word: "sound", emoji: "🔔", meaning: "A sound is something you can hear." },
  "cultivation-g1-leaf-deer-hungry": { word: "hungry", emoji: "🫐", meaning: "When someone is hungry, they need food." },
  "cultivation-g1-fire-bird-nest": { word: "broken", emoji: "🪹", meaning: "Something broken is damaged and needs to be fixed." },
  "cultivation-g1-stone-cub-shelf": { word: "reach", emoji: "🪜", meaning: "To reach something is to get close enough to touch it." },
  "cultivation-g2-cloud-fox-echo": { word: "echo", emoji: "🔊", meaning: "An echo is a sound that comes back after it hits a surface." },
  "cultivation-g2-moon-bunny-tea": { word: "exactly", emoji: "2️⃣", meaning: "Exactly means the amount is correct, with no more or less." },
  "cultivation-g2-leaf-deer-seeds": { word: "sort", emoji: "🫘", meaning: "To sort things is to put similar things into groups." },
  "cultivation-g2-fire-bird-shadow": { word: "shadow", emoji: "☀️", meaning: "A shadow is a dark shape made when something blocks light." },
  "cultivation-g2-stone-cub-canal": { word: "leak", emoji: "💧", meaning: "A leak lets water escape through a hole or crack." },
  "cultivation-g3-cloud-fox-signal": { word: "signal", emoji: "🔔", meaning: "A signal sends information using a sound, light, or action." },
  "cultivation-g3-moon-bunny-map": { word: "landmark", emoji: "🗺️", meaning: "A landmark is a place or feature that helps you know where you are." },
  "cultivation-g3-leaf-deer-habitat": { word: "habitat", emoji: "🌳", meaning: "A habitat gives a living thing the food, water, and shelter it needs." },
  "cultivation-g3-fire-bird-test": { word: "fair", emoji: "🧪", meaning: "A fair test changes one condition and keeps the others the same." },
  "cultivation-g3-stone-cub-budget": { word: "constraint", emoji: "🪢", meaning: "A constraint is a limit a plan must follow." },
  "cultivation-g1-dew-frog-pond": { word: "full", emoji: "💧", meaning: "Something full has as much as it can hold." },
  "cultivation-g1-star-cat-kite": { word: "stuck", emoji: "🪁", meaning: "Something stuck cannot move until someone helps it." },
  "cultivation-g1-wind-crane-feather": { word: "behind", emoji: "↩️", meaning: "Behind means at the back of something." },
  "cultivation-g2-dew-frog-measure": { word: "measure", emoji: "🥛", meaning: "To measure is to find the correct amount." },
  "cultivation-g2-star-cat-map": { word: "direction", emoji: "🧭", meaning: "A direction tells which way to go." },
  "cultivation-g2-wind-crane-shelter": { word: "steady", emoji: "🏠", meaning: "Something steady stays in place and does not wobble." },
  "cultivation-g3-dew-frog-filter": { word: "prevent", emoji: "🛡️", meaning: "To prevent something is to stop it before it happens." },
  "cultivation-g3-star-cat-signals": { word: "signal", emoji: "🏮", meaning: "A signal gives a message using a sound, light, or action." },
  "cultivation-g3-wind-crane-weather": { word: "conclusion", emoji: "💭", meaning: "A conclusion is an idea you reach after looking at clues." },
  "cultivation-g1-peach-panda-basket": { word: "empty", emoji: "🧺", meaning: "Something empty has nothing inside it." },
  "cultivation-g1-pearl-koi-rock": { word: "block", emoji: "🚧", meaning: "To block something is to stop it from moving through." },
  "cultivation-g1-snow-lamb-scarf": { word: "chilly", emoji: "❄️", meaning: "Chilly means a little cold." },
  "cultivation-g1-amber-beetle-light": { word: "glow", emoji: "✨", meaning: "A glow is a soft, gentle light." },
  "cultivation-g1-cloud-pup-letter": { word: "wet", emoji: "💧", meaning: "Something wet has water on it." },
  "cultivation-g1-plum-turtle-steps": { word: "slippery", emoji: "⚠️", meaning: "Something slippery is easy to slide on." },
};
