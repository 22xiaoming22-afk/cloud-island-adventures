import type { CultivationQuest, CultivationTurn } from "@/modules/Cultivation/cultivationContent";

const GUIDE_IMAGE = "/assets/cultivation/little-sage-with-sword.png";
const turn = (id: string, prompt: string, goal: string, easy: string, normal: string, hard: string): CultivationTurn => ({
  id,
  prompt,
  goal,
  hints: { 1: easy, 2: normal, 3: hard },
});
const quest = (data: Omit<CultivationQuest, "guideName" | "guideImage">): CultivationQuest => ({
  ...data,
  guideName: "Your guide",
  guideImage: GUIDE_IMAGE,
});

// A new three-rescue set for every grade. These are intentionally short,
// coherent stories so a child can play three distinct rescues in one sitting.
export const CULTIVATION_DAILY_QUESTS: CultivationQuest[] = [
  quest({
    id: "cultivation-g1-dew-frog-pond", grade: 1, order: 11, title: "Dew Frog and the Empty Pond", location: "Lotus Pool", beastName: "Dew Frog", beastImage: "/assets/cultivation/dew-frog.png",
    opening: "My little pond is low. The lotus flowers need water.", choicePrompt: "What should you bring to fill Dew Frog's pond?",
    choices: [
      { emoji: "💧", label: "Water Bucket", response: "Fresh water splashes into the pond!", correct: true },
      { emoji: "🪨", label: "Round Stone", response: "A stone cannot fill an empty pond.", correct: false },
      { emoji: "🔥", label: "Hot Coal", response: "Hot coal could hurt the lotus flowers.", correct: false },
      { emoji: "🧹", label: "Small Broom", response: "A broom cannot bring water to the pond.", correct: false },
    ],
    successLine: "The pond is full, and the lotus flowers can drink!", targetWords: ["pond", "water", "low", "full", "lotus", "frog", "bucket", "drink", "fresh", "fill"],
    turns: [
      turn("cultivation-g1-dew-pond-problem", "Tell Dew Frog what the pond needs.", "say the pond needs water", "Water.", "The pond needs water.", "Dew Frog's low pond needs fresh water."),
      turn("cultivation-g1-dew-pond-offer", "Offer the water bucket to Dew Frog.", "offer water", "Water for you.", "Here is water for you.", "Dew Frog, I can fill your pond with fresh water."),
      turn("cultivation-g1-dew-pond-result", "Tell Dew Frog what happens after the pond is full.", "say flowers can drink", "Flowers drink.", "The flowers can drink.", "The lotus flowers can drink because the pond is full."),
    ], reward: { name: "Lotus Drop", icon: "🪷" },
  }),
  quest({
    id: "cultivation-g1-star-cat-kite", grade: 1, order: 12, title: "Star Cat and the Stuck Kite", location: "Starlight Hill", beastName: "Star Cat", beastImage: "/assets/cultivation/star-cat.png",
    opening: "My paper kite is caught in a low tree branch.", choicePrompt: "What can you use to bring the kite down safely?",
    choices: [
      { emoji: "🪜", label: "Step Ladder", response: "The ladder reaches the low branch safely.", correct: true },
      { emoji: "✂️", label: "Sharp Scissors", response: "Scissors could cut the paper kite.", correct: false },
      { emoji: "🧊", label: "Ice Cube", response: "An ice cube cannot reach the branch.", correct: false },
      { emoji: "🔔", label: "Tiny Bell", response: "A bell makes sound but cannot reach the kite.", correct: false },
    ],
    successLine: "My bright kite is free again!", targetWords: ["kite", "tree", "branch", "stuck", "ladder", "reach", "safe", "cat", "bright", "down"],
    turns: [
      turn("cultivation-g1-star-kite-place", "Tell Star Cat where the kite is.", "say kite is in tree", "In the tree.", "The kite is in the tree.", "Your bright kite is stuck in the low tree branch."),
      turn("cultivation-g1-star-kite-tool", "Tell Star Cat what can help.", "recommend ladder", "Use a ladder.", "We can use a ladder.", "We can use the step ladder to reach the kite safely."),
      turn("cultivation-g1-star-kite-result", "Tell Star Cat the kite is free.", "say kite is free", "Kite is free!", "Your kite is free now!", "Star Cat, your bright paper kite is safe and free now."),
    ], reward: { name: "Star Ribbon", icon: "🎀" },
  }),
  quest({
    id: "cultivation-g1-wind-crane-feather", grade: 1, order: 13, title: "Wind Crane and the Lost Feather", location: "Breezy Bridge", beastName: "Wind Crane", beastImage: "/assets/cultivation/wind-crane.png",
    opening: "A strong wind blew my blue feather behind the bridge rail.", choicePrompt: "What should you use to pick up the feather safely?",
    choices: [
      { emoji: "🦯", label: "Long Grabber", response: "The long grabber reaches behind the rail safely.", correct: true },
      { emoji: "🏃", label: "Fast Run", response: "Running near the rail is not safe.", correct: false },
      { emoji: "🌬️", label: "More Wind", response: "More wind may blow the feather farther away.", correct: false },
      { emoji: "🧼", label: "Soap Bar", response: "Soap cannot pick up the feather.", correct: false },
    ],
    successLine: "You found my blue feather without climbing the rail!", targetWords: ["wind", "feather", "bridge", "rail", "long", "grab", "safe", "blue", "behind", "crane"],
    turns: [
      turn("cultivation-g1-wind-feather-place", "Tell Wind Crane where the feather is.", "say feather is behind rail", "Behind the rail.", "The feather is behind the rail.", "Your blue feather is behind the bridge rail."),
      turn("cultivation-g1-wind-feather-plan", "Tell Wind Crane how to get it safely.", "use long grabber", "Use the grabber.", "Use the long grabber.", "We can use the long grabber and stay safely on the bridge."),
      turn("cultivation-g1-wind-feather-kind", "Give Wind Crane the feather.", "return feather", "Here is your feather.", "Here is your blue feather.", "Wind Crane, here is your blue feather. You are safe now."),
    ], reward: { name: "Sky Feather", icon: "🪶" },
  }),
  quest({
    id: "cultivation-g2-dew-frog-measure", grade: 2, order: 11, title: "Dew Frog and the Measuring Bowl", location: "Lotus Kitchen", beastName: "Dew Frog", beastImage: "/assets/cultivation/dew-frog.png",
    opening: "The healing tea needs one cup of water, but the bowl has three cups.", choicePrompt: "What should Dew Frog do before mixing the tea?",
    choices: [
      { emoji: "🥛", label: "Measure One Cup", response: "One measured cup follows the tea recipe.", correct: true },
      { emoji: "3️⃣", label: "Use All Three Cups", response: "Three cups would make the tea too watery.", correct: false },
      { emoji: "🪨", label: "Add a Stone", response: "A stone cannot measure water.", correct: false },
      { emoji: "🌬️", label: "Blow on the Bowl", response: "Blowing does not make the amount correct.", correct: false },
    ],
    successLine: "One cup makes the healing tea just right!", targetWords: ["measure", "cup", "water", "recipe", "amount", "one", "three", "less", "correct", "mix"],
    turns: [
      turn("cultivation-g2-dew-measure-need", "How much water does the recipe need?", "state one cup", "One cup.", "It needs one cup.", "The recipe needs exactly one cup of water."),
      turn("cultivation-g2-dew-measure-compare", "Compare three cups with one cup.", "say three is more", "Three is more.", "Three cups are more than one.", "Three cups are two cups more than the recipe needs."),
      turn("cultivation-g2-dew-measure-plan", "Tell Dew Frog what to do.", "measure one cup", "Measure one cup.", "Measure one cup of water.", "Dew Frog should measure one cup of water before mixing the tea."),
    ], reward: { name: "Measuring Pearl", icon: "🔮" },
  }),
  quest({
    id: "cultivation-g2-star-cat-map", grade: 2, order: 12, title: "Star Cat and the Garden Map", location: "Moon Courtyard", beastName: "Star Cat", beastImage: "/assets/cultivation/star-cat.png",
    opening: "The map shows the herb garden east of the red gate and beside the pond.", choicePrompt: "Which clue should Star Cat follow to find the herb garden?",
    choices: [
      { emoji: "🗺️", label: "Go East of the Red Gate", response: "The map's direction leads toward the garden.", correct: true },
      { emoji: "⬅️", label: "Go West of the Gate", response: "West is the opposite direction.", correct: false },
      { emoji: "🏔️", label: "Climb the Tall Mountain", response: "The map says the garden is beside the pond.", correct: false },
      { emoji: "🏠", label: "Stay in the House", response: "The garden is outside near the pond.", correct: false },
    ],
    successLine: "The map led us right to the herb garden!", targetWords: ["map", "east", "west", "gate", "pond", "beside", "garden", "direction", "follow", "find"],
    turns: [
      turn("cultivation-g2-star-map-place", "Tell Star Cat where the garden is.", "say east of gate", "East of gate.", "It is east of the red gate.", "The herb garden is east of the red gate and beside the pond."),
      turn("cultivation-g2-star-map-direction", "Tell Star Cat which way to go.", "go east", "Go east.", "We should go east.", "We should follow the map and go east from the red gate."),
      turn("cultivation-g2-star-map-reason", "Explain why the map helped.", "map shows direction", "It shows the way.", "The map shows the direction.", "The map helped because it showed where the garden was."),
    ], reward: { name: "Garden Map", icon: "🗺️" },
  }),
  quest({
    id: "cultivation-g2-wind-crane-shelter", grade: 2, order: 13, title: "Wind Crane and the Windy Shelter", location: "High Bridge", beastName: "Wind Crane", beastImage: "/assets/cultivation/wind-crane.png",
    opening: "The wind is strong, and the paper shelter keeps folding over.", choicePrompt: "What will make the shelter stronger in the wind?",
    choices: [
      { emoji: "🪢", label: "Tie Strong Ropes", response: "Ropes hold the shelter in place.", correct: true },
      { emoji: "📄", label: "Add More Paper", response: "Loose paper can still fold in the wind.", correct: false },
      { emoji: "🎈", label: "Tie a Balloon", response: "A balloon pulls upward in the wind.", correct: false },
      { emoji: "🍂", label: "Use Dry Leaves", response: "Leaves are too light to hold the shelter.", correct: false },
    ],
    successLine: "The strong ropes hold the shelter steady!", targetWords: ["shelter", "strong", "weak", "rope", "wind", "hold", "steady", "fold", "place", "secure"],
    turns: [
      turn("cultivation-g2-wind-shelter-problem", "Describe the problem with the shelter.", "say wind folds shelter", "Wind folds it.", "The wind folds the shelter.", "The strong wind keeps folding the paper shelter over."),
      turn("cultivation-g2-wind-shelter-solution", "Tell Wind Crane how ropes help.", "ropes hold shelter", "Ropes hold it.", "Strong ropes hold it down.", "Strong ropes can hold the shelter in place."),
      turn("cultivation-g2-wind-shelter-result", "Describe the shelter after using ropes.", "say shelter is steady", "It is steady.", "The shelter is steady now.", "The shelter is secure because the ropes hold it steady."),
    ], reward: { name: "Wind Knot", icon: "🪢" },
  }),
  quest({
    id: "cultivation-g3-dew-frog-filter", grade: 3, order: 11, title: "Dew Frog and the Clear Pond Plan", location: "Lotus Pool", beastName: "Dew Frog", beastImage: "/assets/cultivation/dew-frog.png",
    opening: "After rain, mud flows into the pond. The water looks brown, but the fish need a safe home.", choicePrompt: "Which plan best helps keep future rainwater from carrying mud into the pond?",
    choices: [
      { emoji: "🌿", label: "Plant Grass Along the Bank", response: "Grass roots can hold soil before it reaches the pond.", correct: true },
      { emoji: "🪣", label: "Pour in More Mud", response: "More mud would make the water less clear.", correct: false },
      { emoji: "🪓", label: "Remove Every Plant", response: "Without roots, soil can wash away more easily.", correct: false },
      { emoji: "🎨", label: "Paint the Water Blue", response: "Paint changes color but does not solve the mud problem.", correct: false },
    ],
    successLine: "New grass protects the pond and keeps the fish home clearer!", targetWords: ["filter", "mud", "pond", "bank", "roots", "protect", "clear", "prevent", "rain", "plan"],
    turns: [
      turn("cultivation-g3-dew-filter-cause", "Explain why the pond water became brown.", "rain carries mud", "Mud went in.", "Rain carried mud into it.", "The pond became brown because rain carried loose mud into the water."),
      turn("cultivation-g3-dew-filter-solution", "Explain how grass helps the pond.", "roots hold soil", "Roots hold soil.", "Grass roots hold the soil.", "Grass roots can hold soil on the bank before mud reaches the pond."),
      turn("cultivation-g3-dew-filter-predict", "Predict what will happen after grass grows.", "pond gets clearer", "Clearer pond.", "The pond will be clearer.", "The pond will likely stay clearer because less mud can wash into it."),
    ], reward: { name: "Clearwater Seed", icon: "🌱" },
  }),
  quest({
    id: "cultivation-g3-star-cat-signals", grade: 3, order: 12, title: "Star Cat and the Lantern Signals", location: "Starlight Watch", beastName: "Star Cat", beastImage: "/assets/cultivation/star-cat.png",
    opening: "At night, one lantern flash means wait, and two lantern flashes mean cross the courtyard.", choicePrompt: "What should Star Cat do after seeing two lantern flashes?",
    choices: [
      { emoji: "🚶", label: "Cross the Courtyard", response: "Two flashes are the signal to cross.", correct: true },
      { emoji: "🛑", label: "Wait in Place", response: "Waiting is the signal for only one flash.", correct: false },
      { emoji: "🔦", label: "Turn Off Every Lantern", response: "Turning them off would hide the signal.", correct: false },
      { emoji: "🏃", label: "Run Without Looking", response: "Signals should be checked before moving.", correct: false },
    ],
    successLine: "Star Cat read the signal and crossed at the safe time!", targetWords: ["signal", "flash", "wait", "cross", "courtyard", "meaning", "observe", "safe", "rule", "night"],
    turns: [
      turn("cultivation-g3-star-signal-rule", "Explain what two lantern flashes mean.", "two means cross", "Cross now.", "Two flashes mean cross.", "Two lantern flashes mean it is safe to cross the courtyard."),
      turn("cultivation-g3-star-signal-compare", "Compare one flash and two flashes.", "one wait two cross", "One waits; two cross.", "One flash means wait; two mean cross.", "One lantern flash means wait, while two flashes mean cross."),
      turn("cultivation-g3-star-signal-reason", "Explain why Star Cat should watch the signal.", "signal keeps safe", "It keeps us safe.", "The signal tells us when it is safe.", "Star Cat should watch the lantern signal because it tells when crossing is safe."),
    ], reward: { name: "Signal Star", icon: "⭐" },
  }),
  quest({
    id: "cultivation-g3-wind-crane-weather", grade: 3, order: 13, title: "Wind Crane and the Weather Flags", location: "Cloud Bridge", beastName: "Wind Crane", beastImage: "/assets/cultivation/wind-crane.png",
    opening: "Three flags point east in the morning. By noon they all point west, and dark clouds are moving closer.", choicePrompt: "What is the safest conclusion before Wind Crane flies across the bridge?",
    choices: [
      { emoji: "🌩️", label: "Wind May Be Changing", response: "The flags and dark clouds suggest changing weather.", correct: true },
      { emoji: "☀️", label: "The Weather Cannot Change", response: "The flags have already changed direction.", correct: false },
      { emoji: "🏃", label: "Run Across Without Checking", response: "A careful flyer checks weather clues first.", correct: false },
      { emoji: "🧊", label: "The Bridge Is Made of Ice", response: "The flags do not give evidence about ice.", correct: false },
    ],
    successLine: "Wind Crane checked the clues and waited for safe skies!", targetWords: ["weather", "flag", "wind", "direction", "cloud", "evidence", "conclusion", "change", "safe", "observe"],
    turns: [
      turn("cultivation-g3-wind-weather-observe", "Describe what changed about the flags.", "describe their direction changing from east to west; accept a meaningful short phrase", "They changed from east to west.", "They changed from east to west.", "The flags pointed east in the morning but west by noon."),
      turn("cultivation-g3-wind-weather-infer", "What might the flags and clouds tell Wind Crane?", "wind weather changing", "Wind is changing.", "The weather may be changing.", "The changing flags and dark clouds suggest the wind and weather may be changing."),
      turn("cultivation-g3-wind-weather-decision", "Give the safest plan for Wind Crane.", "wait check skies", "Wait first.", "Wait and check the sky.", "Wind Crane should wait and check for safe weather before flying across the bridge."),
    ], reward: { name: "Weather Banner", icon: "🚩" },
  }),
];
