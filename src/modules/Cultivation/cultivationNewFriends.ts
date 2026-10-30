import type { CultivationQuest, CultivationTurn } from "./cultivationContent";

const turn = (id: string, prompt: string, goal: string, short: string, full: string): CultivationTurn => ({ id, prompt, goal, hints: { 1: short, 2: full, 3: full } });
type Story = {
  slug: string; name: string; title: string; place: string; opening: string; question: string;
  choices: [string, string, string, boolean][]; success: string; words: string[];
  turns: [string, string, string, string][]; reward: string; icon: string;
};
const stories: Story[] = [
  {
    slug: "moss-raccoon", name: "Moss Raccoon", title: "Muddy Paws", place: "Moss Kitchen",
    opening: "My paws are muddy. I want to help make lunch.", question: "What should we do before making lunch?",
    choices: [["🍽️", "Touch the plates", "Wash the mud away before touching plates.", false], ["🧼", "Wash with soap and water", "The mud washes off. The paws are clean!", true], ["🎨", "Paint over the mud", "Paint covers mud but does not clean paws.", false], ["🧤", "Hide paws behind us", "The mud is still on the paws.", false]],
    success: "My paws are clean. I can help with lunch!", words: ["mud", "paws", "clean", "wash", "soap", "water", "lunch", "help", "before", "food"],
    turns: [["Look at my paws. What is on them?", "identify mud on paws", "Mud.", "There is mud on your paws."], ["I want to touch the food. What should I do first?", "wash paws with soap and water before food", "Wash your paws.", "Wash your paws with soap and water."], ["I washed the mud away. Are my paws ready to help make lunch?", "say clean paws are ready for lunch preparation", "Yes, they are clean.", "Yes! Your paws are clean now."]], reward: "Moss Soapstone", icon: "🍃",
  },
  {
    slug: "petal-squirrel", name: "Petal Squirrel", title: "The Torn Bag", place: "Blossom Path",
    opening: "My bag has a hole. The nuts keep falling out.", question: "What can hold the nuts on the way home?",
    choices: [["🧺", "A basket with no holes", "The basket keeps all the nuts together.", true], ["🪢", "A piece of string", "String alone cannot hold all the loose nuts.", false], ["📄", "A flat sheet of paper", "The nuts can roll off the flat paper.", false], ["👜", "The same torn bag", "The nuts will fall through the hole again.", false]],
    success: "All my nuts are in the basket. Let's go home!", words: ["bag", "hole", "nuts", "fall", "basket", "hold", "carry", "home", "together", "torn"],
    turns: [["My nuts keep falling. What is wrong with my bag?", "say bag has a hole or is torn", "A hole.", "Your bag has a hole."], ["Here is a good basket. Where should we put the nuts?", "put nuts in basket", "In the basket.", "Put the nuts in the basket."], ["The nuts stay inside now. How did the basket help?", "basket holds nuts prevents falling", "It holds the nuts.", "The basket keeps the nuts from falling out."]], reward: "Petal Basket Charm", icon: "🌸",
  },
  {
    slug: "dew-hedgehog", name: "Dew Hedgehog", title: "The Droopy Flower", place: "Dew Garden",
    opening: "My flower is droopy. The soil feels dry.", question: "What can help the thirsty flower?",
    choices: [["🪨", "Cover it with rocks", "Rocks do not give the roots a drink.", false], ["✂️", "Cut off every leaf", "The flower needs its leaves to grow.", false], ["💧", "Water the soil gently", "The roots get water from the soil.", true], ["📦", "Put it in a dark box", "A dark box does not give the flower water.", false]],
    success: "The soil is damp. My flower can grow again!", words: ["flower", "dry", "soil", "water", "roots", "gently", "grow", "damp", "leaf", "garden"],
    turns: [["Touch the soil. It has no water. How does it feel?", "say soil is dry", "Dry.", "The soil feels dry."], ["I have a little watering can. Where should the water go?", "water soil or roots", "On the soil.", "Pour water gently onto the soil."], ["The roots have water now. How does this help the flower?", "water helps flower grow or recover", "It helps it grow.", "Water helps the flower grow."]], reward: "Dew Garden Bead", icon: "💧",
  },
  {
    slug: "rain-dragon", name: "Rain Dragon", title: "The Leaf Dam", place: "Rain Courtyard",
    opening: "Leaves block the little water channel. My pond is not getting water.", question: "How can we open the channel?",
    choices: [["🍂", "Add more leaves", "More leaves will block more water.", false], ["🧤", "Lift out the leaves", "The channel opens and water flows through.", true], ["🪨", "Add a big rock", "A rock could block the channel too.", false], ["🎨", "Paint the dry pond", "Paint cannot bring water to the pond.", false]],
    success: "The water is flowing into my pond again!", words: ["leaves", "block", "water", "pond", "flow", "lift", "open", "channel", "dry", "again"],
    turns: [["Look in the channel. What is blocking the water?", "identify leaves blocking water", "Leaves.", "Leaves are blocking the water."], ["The channel is shallow. How can we clear it?", "remove leaves from channel", "Lift out the leaves.", "We can lift the leaves out."], ["The channel is clear. Where can the water go now?", "water flows to pond", "To the pond.", "The water can flow into your pond."]], reward: "Rain Dragon Pearl", icon: "🫧",
  },
  {
    slug: "dawn-phoenix", name: "Dawn Phoenix", title: "Tired Wings", place: "Sunrise Pavilion",
    opening: "I flew a long way. My wings are tired, and I need a break.", question: "What should Dawn Phoenix do now?",
    choices: [["🌬️", "Fly into strong wind", "Strong wind makes flying harder.", false], ["🏁", "Race around the garden", "A race gives tired wings more work.", false], ["🪵", "Rest on a low perch", "The safe perch gives the wings a rest.", true], ["🎒", "Carry a heavy bag", "A heavy bag makes the wings work harder.", false]],
    success: "That rest helped. My wings feel better!", words: ["wings", "tired", "rest", "fly", "low", "perch", "break", "better", "safe", "long"],
    turns: [["I flew all morning. How do my wings feel?", "say wings feel tired", "Tired.", "Your wings feel tired."], ["There is a low perch beside us. What can I do there?", "rest on perch", "Rest there.", "You can rest on the low perch."], ["I took a quiet break. Why was resting helpful?", "rest helps tired wings recover", "Your wings feel better.", "Rest helps your tired wings feel better."]], reward: "Dawn Rest Feather", icon: "🪶",
  },
  {
    slug: "jade-qilin", name: "Jade Qilin", title: "The Lost Chime", place: "Jade Grove",
    opening: "My wind chime fell into the tall grass. It still rings in the breeze, but I cannot see it.", question: "How can we find the hidden chime?",
    choices: [["👂", "Listen for its ring", "The ringing guides us to the chime.", true], ["🙉", "Cover both ears", "Covered ears cannot hear the chime well.", false], ["🥁", "Bang a loud drum", "The loud drum hides the little ringing sound.", false], ["🏠", "Look inside the house", "The chime fell outside in the grass.", false]],
    success: "We followed the sound and found my chime!", words: ["chime", "grass", "ring", "hear", "listen", "sound", "find", "hidden", "quiet", "breeze"],
    turns: [["My chime fell outside. Where is it hiding?", "say chime in tall grass", "In the grass.", "It is hiding in the tall grass."], ["I hear a little ring. How can we find the chime?", "listen or follow ringing sound", "Follow the sound.", "Listen and follow the ringing sound."], ["We found it in the grass. What helped us find it?", "ringing or listening helped locate chime", "The ringing.", "The ringing sound helped us find it."]], reward: "Jade Listening Chime", icon: "🔔",
  },
];

export const CULTIVATION_NEW_FRIEND_QUESTS: CultivationQuest[] = stories.map((story, index) => ({
  id: `cultivation-g1-${story.slug}-rescue`, grade: 1, order: 20 + index,
  title: `${story.name} and ${story.title}`, location: story.place, beastName: story.name,
  beastImage: `/assets/cultivation/${story.slug}-v1.png`, guideName: "Your guide", guideImage: "/assets/cultivation/little-sage-with-sword.png",
  opening: story.opening, choicePrompt: story.question,
  choices: story.choices.map(([emoji, label, response, correct]) => ({ emoji, label, response, correct })),
  successLine: story.success, targetWords: story.words,
  turns: story.turns.map(([prompt, goal, short, full], i) => turn(`cultivation-g1-${story.slug}-turn-${i + 1}`, prompt, goal, short, full)),
  reward: { name: story.reward, icon: story.icon },
}));
