import type { CultivationQuest, CultivationTurn } from "@/modules/Cultivation/cultivationContent";

const guideImage = "/assets/cultivation/little-sage-with-sword.png";
const turn = (id: string, prompt: string, goal: string, easy: string, normal: string, hard: string): CultivationTurn => ({ id, prompt, goal, hints: { 1: easy, 2: normal, 3: hard } });
const quest = (data: Omit<CultivationQuest, "guideName" | "guideImage">): CultivationQuest => ({ ...data, guideName: "Your guide", guideImage });

export const CULTIVATION_GRADE_ONE_EXTRA_QUESTS: CultivationQuest[] = [
  quest({
    id: "cultivation-g1-peach-panda-basket", grade: 1, order: 14, title: "Peach Panda and the Empty Basket", location: "Peach Orchard", beastName: "Peach Panda", beastImage: "/assets/cultivation/peach-panda.png",
    opening: "My peach basket is empty. I want to share fruit with my friends.", choicePrompt: "What should you put in Peach Panda's basket?",
    choices: [
      { emoji: "🍑", label: "Soft Peaches", response: "The basket is ready to share with friends!", correct: true },
      { emoji: "🪨", label: "Heavy Stones", response: "Stones are not fruit to eat.", correct: false },
      { emoji: "🧼", label: "Soap Bubbles", response: "Bubbles are not food for a basket.", correct: false },
      { emoji: "❄️", label: "Cold Snow", response: "Snow melts and cannot be shared as fruit.", correct: false },
    ],
    successLine: "Thank you! Now I can share sweet peaches!", targetWords: ["peach", "basket", "empty", "fruit", "share", "friend", "sweet", "soft", "panda", "give"],
    turns: [
      turn("cultivation-g1-peach-basket-problem", "Tell Peach Panda what is empty.", "say basket is empty", "Empty basket.", "Your basket is empty.", "Peach Panda, your fruit basket is empty."),
      turn("cultivation-g1-peach-basket-offer", "Offer peaches to Peach Panda.", "offer peaches", "Peaches for you.", "Here are some peaches.", "I can put soft peaches in your basket."),
      turn("cultivation-g1-peach-basket-share", "Tell Peach Panda who can eat the peaches.", "say friends can share", "Friends can share.", "Your friends can share them.", "You can share the sweet peaches with your friends."),
    ], reward: { name: "Peach Charm", icon: "🍑" },
  }),
  quest({
    id: "cultivation-g1-pearl-koi-rock", grade: 1, order: 15, title: "Pearl Koi and the Stream Rock", location: "Clear Stream", beastName: "Pearl Koi", beastImage: "/assets/cultivation/pearl-koi.png",
    opening: "A big rock is blocking the small stream. The water cannot flow to my pond.", choicePrompt: "What should you use to move the rock safely?",
    choices: [
      { emoji: "🪵", label: "Strong Wooden Pole", response: "The pole helps move the rock from the stream.", correct: true },
      { emoji: "🧸", label: "Soft Toy", response: "A soft toy is too light to move a rock.", correct: false },
      { emoji: "🍃", label: "Small Leaf", response: "A small leaf cannot push the heavy rock.", correct: false },
      { emoji: "🎨", label: "Blue Paint", response: "Paint does not open the stream.", correct: false },
    ],
    successLine: "The stream flows to my pond again!", targetWords: ["stream", "rock", "water", "flow", "pond", "block", "move", "strong", "pole", "koi"],
    turns: [
      turn("cultivation-g1-koi-rock-problem", "Tell Pearl Koi what blocks the stream.", "say rock blocks stream", "Big rock.", "A big rock blocks it.", "A big rock is blocking the stream water."),
      turn("cultivation-g1-koi-rock-tool", "Tell Pearl Koi how to move the rock.", "use pole", "Use a pole.", "Use the strong pole.", "We can use a strong wooden pole to move the rock."),
      turn("cultivation-g1-koi-rock-result", "Describe the stream after the rock moves.", "say water flows", "Water flows.", "The water flows now.", "The stream can flow to your pond again."),
    ], reward: { name: "Pearl Ripple", icon: "🫧" },
  }),
  quest({
    id: "cultivation-g1-snow-lamb-scarf", grade: 1, order: 16, title: "Snow Lamb and the Cold Walk", location: "Snow Garden", beastName: "Snow Lamb", beastImage: "/assets/cultivation/snow-lamb.png",
    opening: "The mountain path is cold. My neck feels chilly.", choicePrompt: "What should you bring to help Snow Lamb stay warm?",
    choices: [
      { emoji: "🧣", label: "Warm Scarf", response: "The soft scarf keeps Snow Lamb's neck warm.", correct: true },
      { emoji: "🧊", label: "Ice Bowl", response: "Ice would make Snow Lamb colder.", correct: false },
      { emoji: "💦", label: "Wet Towel", response: "A wet towel feels cold on the path.", correct: false },
      { emoji: "🪭", label: "Wind Fan", response: "A fan makes more cold wind.", correct: false },
    ],
    successLine: "My soft scarf keeps me warm on the path!", targetWords: ["snow", "cold", "warm", "scarf", "neck", "path", "soft", "chilly", "lamb", "wear"],
    turns: [
      turn("cultivation-g1-snow-scarf-feeling", "Ask Snow Lamb if it feels cold.", "ask if cold", "Cold?", "Are you cold?", "Snow Lamb, are you feeling cold?"),
      turn("cultivation-g1-snow-scarf-offer", "Offer the scarf to Snow Lamb.", "offer scarf", "Scarf for you.", "Here is a warm scarf.", "You can wear this soft warm scarf."),
      turn("cultivation-g1-snow-scarf-result", "Tell Snow Lamb how the scarf helps.", "say scarf keeps warm", "It keeps you warm.", "The scarf keeps you warm.", "The warm scarf keeps your neck cozy on the cold path."),
    ], reward: { name: "Snow Thread", icon: "🧣" },
  }),
  quest({
    id: "cultivation-g1-amber-beetle-light", grade: 1, order: 17, title: "Amber Beetle and the Dark Bamboo", location: "Bamboo Grove", beastName: "Amber Beetle", beastImage: "/assets/cultivation/amber-beetle.png",
    opening: "The bamboo grove is dark. I cannot see the little path home.", choicePrompt: "What should you bring to light the path?",
    choices: [
      { emoji: "🏮", label: "Glow Lantern", response: "The lantern gives a gentle light along the path.", correct: true },
      { emoji: "⬛", label: "Black Blanket", response: "A black blanket makes the grove darker.", correct: false },
      { emoji: "🕶️", label: "Dark Glasses", response: "Dark glasses do not add any light.", correct: false },
      { emoji: "📦", label: "Closed Box", response: "A closed box hides the path instead.", correct: false },
    ],
    successLine: "The glow lantern shows me the way home!", targetWords: ["amber", "beetle", "dark", "light", "lantern", "path", "home", "see", "glow", "bamboo"],
    turns: [
      turn("cultivation-g1-amber-light-problem", "Describe the bamboo grove.", "say it is dark", "It is dark.", "The bamboo grove is dark.", "The bamboo grove is dark, so Amber Beetle cannot see."),
      turn("cultivation-g1-amber-light-offer", "Offer the lantern to Amber Beetle.", "offer lantern", "Lantern for you.", "Here is a glow lantern.", "Amber Beetle, you can use this glow lantern."),
      turn("cultivation-g1-amber-light-result", "Tell Amber Beetle what light helps it do.", "say light helps see", "Light helps you see.", "The light helps you see the path.", "The gentle lantern light helps you see the path home."),
    ], reward: { name: "Amber Lantern", icon: "🏮" },
  }),
  quest({
    id: "cultivation-g1-cloud-pup-letter", grade: 1, order: 18, title: "Cloud Pup and the Wet Letter", location: "Mist Temple", beastName: "Cloud Pup", beastImage: "/assets/cultivation/cloud-pup.png",
    opening: "A rain drop made my letter wet. I want to keep the words safe.", choicePrompt: "What should you use to dry Cloud Pup's letter?",
    choices: [
      { emoji: "☀️", label: "Warm Sunlight", response: "Warm sunlight can dry the wet paper gently.", correct: true },
      { emoji: "💧", label: "More Water", response: "More water would make the letter wetter.", correct: false },
      { emoji: "🫧", label: "Soap Foam", response: "Soap could damage the written words.", correct: false },
      { emoji: "🧊", label: "Ice Cube", response: "Ice is cold and melts into more water.", correct: false },
    ],
    successLine: "My letter is dry, and the words are safe!", targetWords: ["cloud", "pup", "letter", "wet", "dry", "paper", "word", "rain", "sunlight", "safe"],
    turns: [
      turn("cultivation-g1-cloud-letter-problem", "Tell Cloud Pup what happened to the letter.", "say letter is wet", "The letter is wet.", "Rain made the letter wet.", "A rain drop made your paper letter wet."),
      turn("cultivation-g1-cloud-letter-help", "Tell Cloud Pup how to dry the letter.", "use sunlight", "Use sunlight.", "Use warm sunlight.", "Warm sunlight can gently dry the wet paper."),
      turn("cultivation-g1-cloud-letter-result", "Tell Cloud Pup the words are safe.", "say words safe", "Words are safe.", "Your words are safe now.", "Your letter is dry, and the words are safe now."),
    ], reward: { name: "Cloud Seal", icon: "✉️" },
  }),
  quest({
    id: "cultivation-g1-plum-turtle-steps", grade: 1, order: 19, title: "Plum Turtle and the Slippery Steps", location: "Plum Garden", beastName: "Plum Turtle", beastImage: "/assets/cultivation/plum-turtle.png",
    opening: "Rain made the stone steps slippery. I need to cross them slowly.", choicePrompt: "What should you bring to make the steps safer?",
    choices: [
      { emoji: "🟫", label: "Rough Mats", response: "The rough mats help feet stay steady on the steps.", correct: true },
      { emoji: "🧼", label: "More Soap", response: "Soap would make the steps more slippery.", correct: false },
      { emoji: "🛼", label: "Rolling Skates", response: "Skates are not safe on wet stone steps.", correct: false },
      { emoji: "💧", label: "Water Bucket", response: "More water would keep the steps wet.", correct: false },
    ],
    successLine: "The rough mats help me cross the wet steps safely!", targetWords: ["plum", "turtle", "step", "slippery", "rain", "rough", "mat", "slow", "safe", "cross"],
    turns: [
      turn("cultivation-g1-plum-steps-problem", "Tell Plum Turtle why the steps are slippery.", "say rain made wet", "Rain made them wet.", "Rain made the steps wet.", "The rain made the stone steps wet and slippery."),
      turn("cultivation-g1-plum-steps-tool", "Tell Plum Turtle what can help.", "use rough mats", "Use the mats.", "Use the rough mats.", "We can put rough mats on the wet steps."),
      turn("cultivation-g1-plum-steps-safety", "Tell Plum Turtle how to cross safely.", "walk slowly", "Walk slowly.", "Walk slowly on the mats.", "Walk slowly on the rough mats to cross safely."),
    ], reward: { name: "Plum Step", icon: "🌸" },
  }),
];
