import type { CultivationGrade, CultivationQuest, CultivationWordClue } from "./cultivationContent";

const friends = [
  { slug: "crystal-snail", name: "Crystal Snail", place: "Crystal Garden", icon: "🐌" },
  { slug: "lantern-moth", name: "Lantern Moth", place: "Lantern Pavilion", icon: "🦋" },
  { slug: "lotus-duck", name: "Lotus Duck", place: "Lotus Dock", icon: "🪷" },
  { slug: "reed-ferret", name: "Reed Ferret", place: "Reed Workshop", icon: "🌾" },
] as const;

const olderFriends = [
  { slug: "sun-capybara", name: "Sun Capybara", place: "Sunny Workshop", icon: "☀️" },
  { slug: "maple-bat", name: "Maple Bat", place: "Maple Hollow", icon: "🍁" },
  { slug: "silver-seal", name: "Silver Seal", place: "Silver Shore", icon: "🦭" },
  { slug: "plum-parrot", name: "Plum Parrot", place: "Plum Studio", icon: "🪶" },
  { slug: "jade-pangolin", name: "Jade Pangolin", place: "Jade Trail", icon: "🌿" },
  { slug: "silk-spider", name: "Silk Spider", place: "Silk Arbor", icon: "🕸️" },
  { slug: "tide-axolotl", name: "Tide Axolotl", place: "Tide Pool", icon: "💧" },
  { slug: "sand-meerkat", name: "Sand Meerkat", place: "Sand Workshop", icon: "🏺" },
] as const;

type Scene = {
  grade: CultivationGrade; friend: 0 | 1 | 2 | 3; key: string; title: string;
  opening: string; question: string;
  choices: [emoji: string, label: string, response: string, correct: boolean][];
  turns: [prompt: string, goal: string, shortHint: string, fullHint: string][];
  words: string[]; clue: CultivationWordClue; success: string; reward: string;
};

const scenes: Scene[] = [
  {
    grade: 1, friend: 0, key: "low-door", title: "The Low Door",
    opening: "My shell bumps the top of this little door. The garden gate beside it is tall and open.",
    question: "How can Crystal Snail get into the garden?",
    choices: [["🚪", "Use the open garden gate", "The tall gate has room for the shell.", true], ["🐌", "Push harder through the little door", "The shell still cannot fit under the door.", false], ["🪨", "Put a rock in the doorway", "A rock leaves even less space.", false], ["🧺", "Wear a basket on the shell", "The basket makes the snail taller.", false]],
    turns: [["What bumps the top of the little door?", "identify the shell", "Your shell.", "Your shell bumps the door."], ["Which way has room for my shell?", "choose the tall open gate", "The tall gate.", "Go through the tall garden gate."], ["I got through the gate! Why did it work?", "gate is tall enough for shell", "It is tall.", "The gate is tall enough for your shell."]],
    words: ["shell", "door", "tall", "little", "open", "gate", "fit", "room"], clue: { word: "fit", emoji: "🚪", meaning: "To fit is to have enough space." }, success: "My shell fits. I made it into the garden!", reward: "Crystal Gate Bead",
  },
  {
    grade: 1, friend: 1, key: "loose-ribbon", title: "The Loose Ribbon",
    opening: "The ribbon on my gift box came untied. The ends hang loose.", question: "How can we hold the gift box closed?",
    choices: [["✂️", "Cut the ribbon into tiny pieces", "Tiny pieces will not wrap around the box.", false], ["🎀", "Tie the ribbon into a bow", "The tied ribbon holds the lid down.", true], ["📦", "Take the lid away", "Without its lid, the box stays open.", false], ["🪶", "Put a feather beside the box", "The feather does not hold the lid down.", false]],
    turns: [["Look at the ribbon. Is it tied or loose?", "say ribbon is loose or untied", "Loose.", "The ribbon is loose."], ["The ribbon wraps around the box. What should we do with its ends?", "tie ends into bow or knot", "Tie a bow.", "Tie the ends into a bow."], ["The lid stays down now. What is holding it closed?", "tied ribbon holds box closed", "The ribbon.", "The tied ribbon holds the box closed."]],
    words: ["ribbon", "gift", "box", "loose", "tie", "bow", "lid", "closed"], clue: { word: "loose", emoji: "🎀", meaning: "Something loose is not held tightly." }, success: "My gift stays in its box. Thank you!", reward: "Lantern Ribbon Pin",
  },
  {
    grade: 1, friend: 2, key: "toy-boat", title: "The Drifting Toy",
    opening: "My toy boat floats away from the dock. Its long string is still beside my feet.", question: "How can Lotus Duck bring the toy back?",
    choices: [["✂️", "Cut the string", "Then we lose our way to pull it back.", false], ["🌬️", "Blow the boat farther away", "That moves it away from the dock.", false], ["🧵", "Pull the string gently", "The string brings the boat back to the dock.", true], ["🪨", "Throw a rock at the boat", "A rock could break the toy.", false]],
    turns: [["Is my boat coming closer or moving away?", "say toy boat moves away", "Moving away.", "Your toy boat is moving away."], ["The string is still tied to the boat. How can I bring it back?", "gently pull string", "Pull the string.", "Pull the string gently."], ["The boat is back. Where can I put it so it will not float away?", "put boat on dry dock or in box on dock", "On the dock.", "Put the boat on the dry dock."]],
    words: ["toy", "boat", "float", "away", "string", "pull", "gently", "dock"], clue: { word: "float", emoji: "⛵", meaning: "To float is to stay on top of water." }, success: "My toy boat is safely back on the dock!", reward: "Lotus Boat Charm",
  },
  {
    grade: 1, friend: 3, key: "rolling-bead", title: "The Rolling Bead",
    opening: "My blue bead rolled under a low bench. I can see it, but my paw cannot reach it.", question: "What can move the bead toward us?",
    choices: [["🧹", "Slide a long soft brush underneath", "The brush gently sweeps the bead toward us.", true], ["🥣", "Hold a bowl above the bench", "The bowl cannot reach under the bench.", false], ["🪨", "Block the gap with a rock", "The rock blocks our way to the bead.", false], ["📖", "Read a book on the bench", "Reading does not move the bead.", false]],
    turns: [["Where did my blue bead roll?", "bead under bench", "Under the bench.", "Your bead rolled under the bench."], ["This soft brush is long enough. What can we do with it?", "gently brush bead out toward us", "Brush it out.", "Gently brush the bead toward us."], ["We got the bead. Where can I keep it so it will not roll away?", "put bead in container such as bowl box bag", "In a bowl.", "Keep the bead in a small bowl."]],
    words: ["bead", "blue", "roll", "under", "bench", "reach", "brush", "keep"], clue: { word: "under", emoji: "⬇️", meaning: "Under means below something." }, success: "My bead is back in its bowl!", reward: "Reed Bead Keeper",
  },
  {
    grade: 2, friend: 0, key: "parcel-ramp", title: "The Parcel Ramp",
    opening: "My parcel must go onto a low shelf. One board reaches the shelf gently. Another is short and very steep.", question: "Which board makes the parcel easier to push up?",
    choices: [["📐", "The short, steep board", "The steep slope is harder to push up.", false], ["🪵", "The long, gentle board", "The gentle slope makes pushing easier.", true], ["🧱", "A board standing straight up", "A straight wall is not a ramp.", false], ["📏", "A board lying below the shelf", "It must reach the shelf to work.", false]],
    turns: [["How is the short board different from the long one?", "short board steeper or long board gentler", "It is steeper.", "The short board makes a steeper slope."], ["I need an easier push. Which ramp should I choose, and why?", "choose long gentle ramp easier to push", "The long, gentle ramp.", "Choose the long ramp because its slope is gentle."], ["The parcel is on the shelf. How did the ramp help?", "push up slope rather than lift parcel", "We pushed instead of lifting.", "The ramp let us push the parcel up instead of lifting it."]],
    words: ["parcel", "shelf", "ramp", "slope", "gentle", "steep", "push", "lift"], clue: { word: "steep", emoji: "📐", meaning: "A steep slope rises sharply." }, success: "The parcel reached the shelf with a gentle push!", reward: "Crystal Ramp Token",
  },
  {
    grade: 2, friend: 1, key: "gift-order", title: "The Gift Steps",
    opening: "I have an empty gift box, a bead, a lid, and a ribbon. The bead must go inside before the box is closed.", question: "Which plan packs the gift correctly?",
    choices: [["📦", "Close it, then leave the bead outside", "The bead needs to be inside the gift.", false], ["🎀", "Tie the empty box and stop", "The gift is still missing its bead.", false], ["💎", "Add the bead, close it, then tie", "The bead is inside and the box is secure.", true], ["🪢", "Tie the bead outside the empty box", "This leaves the bead outside, not inside.", false]],
    turns: [["What needs to go inside the gift box?", "the bead goes inside", "The bead.", "The bead needs to go inside."], ["The bead is inside now. What should we do before tying the ribbon?", "close box with lid", "Put on the lid.", "Put the lid on the box before tying the ribbon."], ["Why did we put the bead in before closing the box?", "closed box prevents adding gift unless reopened", "So the gift is inside.", "We needed the gift inside before the lid closed the box."]],
    words: ["empty", "inside", "before", "after", "close", "ribbon", "order", "gift"], clue: { word: "order", emoji: "🔢", meaning: "Order tells which step comes first, next, and last." }, success: "The bead is inside, the lid is on, and the bow is tied!", reward: "Lantern Gift Seal",
  },
  {
    grade: 2, friend: 2, key: "leaking-cup", title: "The Leaking Cup",
    opening: "I filled a cup for my thirsty friend. Drops fall through a crack near the bottom. Another cup has no cracks.", question: "How can I carry the water without losing it?",
    choices: [["💧", "Pour it into the unbroken cup", "The unbroken cup keeps the water inside.", true], ["🥤", "Fill the cracked cup again", "Water will still leak through the crack.", false], ["🧢", "Cover only the top of the cup", "The crack near the bottom still leaks.", false], ["🧺", "Pour it into a woven basket", "Water runs through the gaps in the basket.", false]],
    turns: [["Why is the water level going down?", "water leaks through crack", "It leaks through a crack.", "Water is leaking through the crack near the bottom."], ["What is different about the other cup?", "other cup unbroken no cracks", "It has no cracks.", "The other cup has no cracks, so it can hold water."], ["The water stays in the new cup. What can I do now?", "bring water to thirsty friend", "Take it to your friend.", "You can carry the water to your thirsty friend."]],
    words: ["cup", "crack", "bottom", "leak", "drops", "carry", "unbroken", "thirsty"], clue: { word: "leak", emoji: "💧", meaning: "To leak is to let liquid escape through a hole or crack." }, success: "My friend gets a full cup of water!", reward: "Lotus Water Cup",
  },
  {
    grade: 2, friend: 3, key: "tool-labels", title: "The Mixed Tools",
    opening: "My paintbrushes and spoons got mixed together. I need the brushes for painting and the spoons for stirring soup.", question: "How can we make the tools easy to find?",
    choices: [["🧺", "Mix them in a larger basket", "They would still be mixed together.", false], ["🏷️", "Sort them into two labeled pots", "Each type has its own easy-to-find place.", true], ["📦", "Hide both types under one lid", "Hiding them does not sort them.", false], ["🎨", "Put every tool with the paint", "The soup spoons need their own place.", false]],
    turns: [["Which tools do we need for painting?", "paintbrushes used for painting", "The brushes.", "We need the paintbrushes for painting."], ["The brushes are in one pot. Where should the spoons go?", "spoons in separate pot", "In the other pot.", "Put the spoons together in the other pot."], ["Why do labels help after we sort the tools?", "labels show contents help find correct tools", "They show what is inside.", "The labels show where each tool belongs."]],
    words: ["tools", "brushes", "spoons", "sort", "label", "pot", "paint", "stir"], clue: { word: "sort", emoji: "🏷️", meaning: "To sort is to put things into groups." }, success: "Now I can find the right tool for each job!", reward: "Reed Tool Tag",
  },
  {
    grade: 3, friend: 0, key: "dry-route", title: "The Changing Path",
    opening: "The low garden path floods after rain. The raised stone path stays dry. Rain clouds are coming, and I carry a paper invitation.", question: "Which plan best protects the invitation?",
    choices: [["🌧️", "Take the low path when rain starts", "That path is likely to flood again.", false], ["📜", "Leave the invitation on the low path", "Floodwater could reach the paper.", false], ["🛤️", "Use the raised path and cover the paper", "The higher route and cover both protect the invitation.", true], ["⏳", "Wait in the low path for rain", "Waiting there leaves us where water collects.", false]],
    turns: [["Which past observation tells us where water may collect?", "low path floods after rain", "The low path flooded.", "The low path flooded after rain before."], ["How can we protect the invitation on this trip?", "protect paper with a cover or avoid floodwater on the raised dry path; accept one useful protective step or a combined plan; reject leaving the invitation in floodwater", "Use the high path and a cover.", "Take the raised path and keep the invitation covered."], ["We arrived with dry paper. Why was our plan safer than using the low path?", "the low path floods after rain while our plan avoided floodwater or kept the paper dry; accept one stated benefit", "It kept the paper dry.", "We avoided the flooded path and kept the paper dry."]],
    words: ["raised", "flood", "route", "protect", "invitation", "observe", "cover", "risk"], clue: { word: "raised", emoji: "⬆️", meaning: "Raised means lifted above the surrounding ground." }, success: "The invitation is dry and ready to deliver!", reward: "Crystal Safe-Path Seal",
  },
  {
    grade: 3, friend: 1, key: "ribbon-test", title: "The Ribbon Test",
    opening: "My paper ribbons tear when wet. I want to compare paper and cloth ribbons in rain. Their width and length can be the same.", question: "Which test makes the comparison fair?",
    choices: [["🧪", "Wet equal-sized samples with equal water", "Only the material changes, so we can compare it.", true], ["☀️", "Keep cloth dry but soak the paper", "Different amounts of water make the test unfair.", false], ["📏", "Use wide cloth and very thin paper", "Size and material would both change.", false], ["💭", "Choose cloth without testing either ribbon", "A guess does not compare how they behave.", false]],
    turns: [["What one thing should be different in our two samples?", "material paper versus cloth", "The material.", "Only the material should differ: paper or cloth."], ["What should we keep the same for a fair test?", "same dimensions and amount water; accept one valid controlled condition", "The size and water.", "Keep the ribbon sizes and the amount of water the same."], ["In our test, paper tore but cloth stayed whole. What does that tell us for this rainy trip?", "tested cloth better resisted water choose cloth based result", "Use the cloth ribbon.", "The cloth ribbon held up better in our test, so it is the better choice for this trip."]],
    words: ["compare", "material", "sample", "equal", "fair", "test", "cloth", "result"], clue: { word: "compare", emoji: "⚖️", meaning: "To compare is to look for similarities and differences." }, success: "We used our test results to choose a stronger ribbon!", reward: "Lantern Test Ribbon",
  },
  {
    grade: 3, friend: 2, key: "boat-clues", title: "The Boat Trail",
    opening: "My toy boat has one red sail. I see a blue cup by the reeds and a small red triangle behind a low stone. The rest is hidden.", question: "Which clue should we check first?",
    choices: [["🥤", "The blue cup by the reeds", "Its color and shape do not match the sail.", false], ["🔺", "The red triangle behind the stone", "It could be the red sail, so we should look.", true], ["🪵", "A bare plank behind us", "Nothing there matches the missing boat.", false], ["🏠", "A closed box far from the water", "We have no clue that the boat went there.", false]],
    turns: [["Which part of my boat could look like a red triangle?", "red sail", "The sail.", "The red sail could look like a triangle."], ["Does seeing the triangle prove we found the boat? What should we do?", "not proof look behind stone to check", "No. Look behind the stone.", "No. We should look behind the stone to check."], ["We looked and found the boat attached to the sail. How did we go from a clue to being sure?", "checked hidden object to confirm clue", "We checked behind the stone.", "The triangle was a clue; seeing the whole boat confirmed it."]],
    words: ["sail", "triangle", "clue", "hidden", "check", "prove", "confirm", "whole"], clue: { word: "confirm", emoji: "🔎", meaning: "To confirm is to check that something is true." }, success: "We checked the clue and found my toy boat!", reward: "Lotus Clue Compass",
  },
  {
    grade: 3, friend: 3, key: "falling-tools", title: "The Falling Tools",
    opening: "A tall tool pot tips over when I add long brushes. Its base is narrow. The shelf is flat, and nobody bumps it.", question: "Which change best addresses why it tips?",
    choices: [["🎨", "Paint the pot a brighter color", "Color does not change its balance.", false], ["🖌️", "Add more long brushes on top", "More weight high up can make tipping worse.", false], ["🏺", "Use a shorter pot with a wider base", "The wider base and lower shape help it stay steady.", true], ["🪨", "Put a pebble under one edge", "That makes the pot uneven and less steady.", false]],
    turns: [["What detail suggests the problem is balance, not someone bumping the pot?", "tips with long brushes narrow base despite flat shelf no bumps", "It tips when long brushes go in.", "It tips when long brushes are added even though nobody bumps it."], ["How could a wider base and shorter pot help?", "improve stability spread support lower weight", "It would be steadier.", "A wider base gives more support, and a shorter pot keeps the weight lower."], ["The new pot stays upright with the same brushes. What evidence suggests our change helped?", "same brushes new pot no tipping", "It no longer tips.", "The same brushes no longer tip the pot over after we changed its shape."]],
    words: ["base", "narrow", "wide", "balance", "steady", "support", "upright", "evidence"], clue: { word: "steady", emoji: "🏺", meaning: "Something steady stays in place without wobbling or falling." }, success: "The tools stay upright and the workshop is tidy!", reward: "Reed Balance Badge",
  },
];

const sceneId = (s: Scene) => `cultivation-g${s.grade}-${friends[s.friend].slug}-${s.key}`;
export const CULTIVATION_GARDEN_FRIEND_QUESTS: CultivationQuest[] = scenes.map(s => {
  // Keep the original quest/turn IDs so completed rescues and transcripts survive.
  // Each of these twelve stories now introduces its own distinct spirit beast.
  const f = s.grade === 1 ? friends[s.friend] : olderFriends[(s.grade - 2) * 4 + s.friend];
  return {
    id: sceneId(s), grade: s.grade, order: (s.grade === 1 ? 26 : 14) + s.friend,
    title: `${f.name} and ${s.title}`, location: f.place, beastName: f.name,
    beastImage: `/assets/cultivation/${f.slug}-v1.png`, guideName: "Your guide", guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: s.opening, choicePrompt: s.question,
    choices: s.choices.map(([emoji, label, response, correct]) => ({ emoji, label, response, correct })),
    turns: s.turns.map(([prompt, goal, short, full], i) => ({ id: `${sceneId(s)}-turn-${i + 1}`, prompt, goal, hints: { 1: short, 2: full, 3: full } })),
    targetWords: s.words, successLine: s.success, reward: { name: s.reward, icon: f.icon },
  };
});
export const CULTIVATION_GARDEN_WORD_CLUES: Record<string, CultivationWordClue> = Object.fromEntries(scenes.map(s => [sceneId(s), s.clue]));
