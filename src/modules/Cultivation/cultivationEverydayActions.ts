import type { CultivationQuest, CultivationWordClue } from "./cultivationContent";

// Sixty teacher-written speaking prompts, grouped into fifteen coherent scenes.
const scenes = [
  {
    slug: "snack", beast: "Berry Hamster", image: "berry-hamster-v1", place: "Picnic Garden", title: "Snack Time", icon: "🥪",
    opening: "I have bread and a jar of jam. The lid screws on. I cannot get it open.",
    question: "How can we open the jar?",
    choices: [["🔄", "Turn the lid", "Yes! Turning loosens the lid.", true], ["🥄", "Tap the bread", "The lid is still closed.", false], ["🧺", "Hide the jar", "We still cannot reach the jam.", false]],
    turns: [
      ["The lid is still on the jam jar. Tell me how to open it.", "Twist it open.", "Twist the lid to open the jar.", "turn or twist the lid to open the jar; accept open it by turning, not break the jar"],
      ["The jar is open. The loose lid is in my paw. Where should I put it?", "Put it down.", "Put the lid down on the table.", "put the lid down on a safe surface; accept on the table"],
      ["The bread has no jam yet. What should I do with this spoonful of jam?", "Spread it on.", "Spread the jam on the bread.", "put or spread jam on bread; accept jam on the bread"],
      ["Our snack is ready. I cannot reach the napkin beside you. How can you help me?", "Pass it to you.", "I can pass you the napkin.", "offer to pass or give the napkin to Berry Hamster"],
    ], words: ["twist", "open", "lid", "jar", "jam", "bread", "spread", "pass", "napkin"],
    clue: { word: "twist", emoji: "🔄", meaning: "Twist means turn something around." }, success: "The jar is open. We can enjoy our snack!", reward: "Picnic Helper Ribbon",
  },
  {
    slug: "toys", beast: "Pebble Badger", image: "pebble-badger-v1", place: "Play Room", title: "The Messy Play Room", icon: "🧸",
    opening: "A toy car is on the path to my chair. Its box is empty.", question: "How can we clear the path?",
    choices: [["🚗", "Leave the car there", "The car still blocks our feet.", false], ["📦", "Move the car into its box", "The path will be clear.", true], ["🧩", "Add more toys", "More toys will block the path.", false]],
    turns: [
      ["The toy car is still on the floor. Tell me how to lift it.", "Pick it up.", "Pick up the toy car.", "pick up or lift the toy car from the floor"],
      ["I have the car now. Its empty box is beside me. Where does the car go?", "Put it in.", "Put it in the box.", "put car in its box; accept in the box"],
      ["The car is in the box. The box lid is open. What should I do before carrying it?", "Close it.", "Close the lid.", "close the box or its lid"],
      ["The closed box belongs on the low shelf. Tell me what to do with it.", "Put it away.", "Put the box away on the shelf.", "put the box away on the shelf; accept on the shelf"],
    ], words: ["pick", "up", "toy", "car", "box", "in", "close", "away", "shelf"],
    clue: { word: "pick", emoji: "🧸", meaning: "Pick something up means lift it from where it is." }, success: "The toys are away. The path is clear!", reward: "Tidy Toy Ribbon",
  },
  {
    slug: "rain", beast: "Clover Alpaca", image: "clover-alpaca-v1", place: "Rainy Porch", title: "Getting Ready for Rain", icon: "🧥",
    opening: "I need to walk home in the rain. My coat is on the hook.", question: "What will help keep my body dry?",
    choices: [["🧥", "Wear a raincoat", "The coat keeps rain off your body.", true], ["🩳", "Carry dry shorts", "Carrying shorts will not cover your body.", false], ["🪭", "Wave a fan", "A fan will not keep rain off you.", false]],
    turns: [
      ["My raincoat is off the hook now. Tell me what to do before going outside.", "Put it on.", "Put on your raincoat.", "put on or wear the raincoat"],
      ["My coat is on, but the front is open. It has a zipper. What should I do?", "Zip it up.", "Zip up your coat.", "zip up or close the coat using its zipper"],
      ["We are home now. My wet coat is dripping on the rug. What should I do before sitting down?", "Take it off.", "Take off your wet coat.", "remove or take off the wet coat"],
      ["The coat is off. There is a hook above the drip tray. Where should I put the coat?", "Hang it up.", "Hang the coat on the hook.", "hang coat on hook over tray; accept on the hook"],
    ], words: ["coat", "rain", "on", "zip", "up", "off", "hang", "hook", "wet", "dry"],
    clue: { word: "zip", emoji: "🧥", meaning: "Zip up means close something with its zipper." }, success: "My coat is hanging up. The rug stays dry!", reward: "Rainy Day Ribbon",
  },
  {
    slug: "table", beast: "Maple Beaver", image: "maple-beaver-v1", place: "Snack Room", title: "Cleaning the Table", icon: "🧽",
    opening: "Snack time is over. A used paper wrapper is on the table. The bin is beside us.", question: "Where should the used wrapper go?",
    choices: [["🛏️", "Under the pillow", "That would make the bed messy.", false], ["🗑️", "In the bin", "Yes, that clears the rubbish away.", true], ["🥣", "In the clean bowl", "The clean bowl is for food.", false]],
    turns: [
      ["The used wrapper is still beside my plate. Tell me to remove it from the table.", "Take it away.", "Take the wrapper away.", "remove or take away the wrapper; not take away the food or add rubbish"],
      ["I am holding the used wrapper. The bin is open. What should I do next?", "Throw it away.", "Put the wrapper in the bin.", "put or throw the wrapper in the bin"],
      ["The wrapper is gone. There is spilled water on the table. Here is a cloth. What should I do?", "Wipe it up.", "Wipe up the water with the cloth.", "wipe or dry spilled water with cloth"],
      ["The table is dry. The chair sticks out into our walking path. What should I do with it?", "Push it in.", "Push the chair under the table.", "push or move chair under table to clear path"],
    ], words: ["take", "away", "wrapper", "bin", "throw", "wipe", "water", "cloth", "push", "chair"],
    clue: { word: "away", emoji: "🗑️", meaning: "Take it away means move it from here." }, success: "The table is clean. We can walk past safely!", reward: "Clean Table Ribbon",
  },
  {
    slug: "bag", beast: "Daisy Duckling", image: "daisy-duckling-v1", place: "Reading Nook", title: "Packing My Bag", icon: "🎒",
    opening: "It is time to go home. My book is on the table, and my bag is empty.", question: "How can I carry my book home?",
    choices: [["🪟", "Leave it by the window", "The book will not come home with you.", false], ["💧", "Put it in water", "Water will damage the book.", false], ["🎒", "Pack it in the bag", "The bag can hold your book.", true]],
    turns: [
      ["My book is open on the table. What should I do before putting it in my bag?", "Close it.", "Close the book.", "close or shut the book"],
      ["The book is closed. My bag is open and empty. Tell me where to put the book.", "Put it in.", "Put the book in your bag.", "put book in bag; accept in your bag"],
      ["My book is in the bag. The bag zipper is open. What should I do so the book stays inside?", "Zip it up.", "Zip up your bag.", "zip up or close bag"],
      ["My bag is ready. I need my hands free to hold the rail outside. How should I carry my backpack?", "Put it on.", "Put the backpack on your back.", "wear backpack on back or shoulders to keep hands free"],
    ], words: ["book", "bag", "close", "in", "zip", "up", "backpack", "back", "carry", "on"],
    clue: { word: "backpack", emoji: "🎒", meaning: "A backpack is a bag you wear on your back." }, success: "My book is packed. I am ready to go home!", reward: "Ready Bag Ribbon",
  },
  {
    slug: "wash", beast: "Petal Elephant", image: "petal-elephant-v1", place: "Garden Sink", title: "Clean Before Snack", icon: "🧼",
    opening: "My hands are muddy after playing. I want to eat an apple.", question: "What should I do before eating?",
    choices: [["🧼", "Wash with soap and water", "Yes! Clean hands are ready for snack.", true], ["🍎", "Rub mud on the apple", "That would make the apple dirty.", false], ["🧤", "Hide my hands", "Your hands would still be dirty.", false]],
    turns: [
      ["I am at the sink. No water is coming out. What should I do with the tap?", "Turn it on.", "Turn on the tap.", "turn on the tap to start water; accept start the water"],
      ["My hands are wet. I have soap on them. What should I do with my hands?", "Rub them together.", "Rub your hands together with the soap.", "rub or scrub hands with soap; accept wash your hands"],
      ["I rubbed my hands with soap. They are covered in bubbles. What should I do under the water?", "Rinse them off.", "Rinse the soap off your hands.", "rinse soap off hands with water; not add more mud"],
      ["The soap is gone. I turned off the tap. My hands are wet. Here is a clean towel. What next?", "Dry them.", "Dry your hands with the towel.", "dry or wipe hands with clean towel"],
    ], words: ["hands", "mud", "wash", "soap", "water", "tap", "rub", "rinse", "dry", "towel"],
    clue: { word: "rinse", emoji: "💧", meaning: "Rinse means wash something off with water." }, success: "My hands are clean and dry. Snack time!", reward: "Clean Hands Ribbon",
  },
  {
    slug: "seed", beast: "Peach Goat", image: "peach-goat-v1", place: "Flower Garden", title: "A Home for My Seed", icon: "🌱",
    opening: "I have a flower seed and a pot of soil. I do not know where the seed goes.", question: "Where can the seed grow?",
    choices: [["📚", "Between book pages", "A book has no soil for roots.", false], ["🌱", "In the soil", "Yes! The roots can grow there.", true], ["🧦", "Inside a dry sock", "A sock is not a home for roots.", false]],
    turns: [
      ["The pot is full of soil. I have a small spoon. How can I make a little space for the seed?", "Dig a hole.", "Dig a small hole in the soil.", "dig or make a small hole in soil"],
      ["The small hole is ready. I am holding the seed. Where should I put it?", "Put it in.", "Put the seed in the hole.", "put seed in hole; accept in the hole"],
      ["The seed is in the hole. It is not covered yet. What should I put over it?", "Cover it with soil.", "Put a little soil over the seed.", "cover seed with a little soil; accept soil"],
      ["The seed is covered. The soil is dry. I have a small cup of water. What should I do?", "Pour some water in.", "Pour a little water onto the soil.", "add a little water to soil; accept water it; not flood pot"],
    ], words: ["seed", "pot", "soil", "dig", "hole", "put", "cover", "pour", "water", "grow"],
    clue: { word: "dig", emoji: "🥄", meaning: "Dig means move soil to make a hole." }, success: "My seed has a little home. Let us watch it grow!", reward: "Seed Planter Ribbon",
  },
  {
    slug: "bed", beast: "Mint Tapir", image: "mint-tapir-v1", place: "Cloud Bedroom", title: "My Cozy Bed", icon: "🛏️",
    opening: "My pillow fell on the floor. My blanket is in a pile. I want a tidy bed.", question: "Where does my pillow belong?",
    choices: [["🛏️", "On the bed", "Yes! Your head can rest on it.", true], ["🚪", "Outside the door", "Your pillow would be far from your bed.", false], ["🗑️", "In the bin", "The pillow is not rubbish.", false]],
    turns: [
      ["The pillow is still on the floor. Tell me how to lift it.", "Pick it up.", "Pick up the pillow.", "pick up or lift pillow from floor"],
      ["I am holding the pillow. Where should I put it for my head?", "Put it on the bed.", "Put the pillow at the top of the bed.", "put pillow on bed; accept at head or top of bed"],
      ["The pillow is ready. The blanket is in a pile at my feet. How can I cover the bed?", "Spread it out.", "Spread the blanket over the bed.", "spread or pull blanket out over bed; not keep in pile"],
      ["The bed is ready. It is dark, and I want to look at my picture book. The lamp is off. What should I do?", "Turn it on.", "Turn on the lamp.", "turn on lamp or light to see book"],
    ], words: ["pillow", "floor", "bed", "blanket", "pick", "spread", "lamp", "dark", "on", "book"],
    clue: { word: "spread", emoji: "🛏️", meaning: "Spread it out means open it over a bigger space." }, success: "My bed is cozy. I can look at my book!", reward: "Cozy Bed Ribbon",
  },
  {
    slug: "picnic", beast: "Amber Kangaroo", image: "amber-kangaroo-v1", place: "Picnic Meadow", title: "A Picnic for Two", icon: "🧺",
    opening: "My friend and I have lunch in a basket. The grass is wet. We have a dry picnic mat.", question: "How can we keep our clothes dry?",
    choices: [["💧", "Sit in the puddle", "The puddle would make us wet.", false], ["🧺", "Sit on the dry mat", "Yes! The mat keeps us off wet grass.", true], ["🌧️", "Pour water on our seats", "That would make the seats wet.", false]],
    turns: [
      ["Our dry mat is folded. What should I do before we sit on it?", "Unfold it.", "Unfold the mat and lay it down.", "unfold, open or spread mat out for sitting"],
      ["The mat is flat on the grass. The basket is closed. What should I do to reach our lunch?", "Open it.", "Open the basket.", "open basket or lift its lid"],
      ["The basket is open. Our lunch boxes are inside. What should I do before opening the boxes?", "Take them out.", "Take the lunch boxes out of the basket.", "take lunch boxes out of basket; accept take it out"],
      ["We finished eating. I packed the boxes and cleaned the mat. How can I make the mat small again?", "Fold it up.", "Fold up the picnic mat.", "fold mat up to make it small; accept roll it up"],
    ], words: ["picnic", "mat", "wet", "dry", "unfold", "basket", "open", "take", "out", "fold"],
    clue: { word: "unfold", emoji: "🧺", meaning: "Unfold means open something that was folded." }, success: "Our picnic is all packed up. Thank you!", reward: "Picnic Packer Ribbon",
  },
  {
    slug: "plant", beast: "Moss Sloth", image: "moss-sloth-v1", place: "Sunny Plant Porch", title: "My Thirsty Plant", icon: "🪴",
    opening: "My small plant has droopy leaves. Its soil is very dry. There is water in a jug.", question: "What does my plant need?",
    choices: [["🧸", "A toy beside it", "A toy will not wet the dry soil.", false], ["🧂", "A spoon of salt", "Salt will not help our plant.", false], ["💧", "A little water", "Yes! The roots need a drink.", true]],
    turns: [
      ["My watering can is empty. The jug has water. How can I put water in the can?", "Fill it up.", "Pour water into the watering can.", "fill watering can with water from jug; accept pour water in"],
      ["The can has water now. The soil in the pot is dry. Where should I pour a little water?", "On the soil.", "Pour a little water onto the soil.", "water soil in pot; accept water the plant"],
      ["I watered the soil. A little water spilled on the floor. Here is a cloth. What should I do?", "Wipe it up.", "Wipe up the spilled water.", "wipe or dry spilled water on floor with cloth"],
      ["The floor is dry. The plant is behind a closed curtain. It needs light. What should I do with the curtain?", "Open it.", "Open the curtain to let in light.", "open curtain so light reaches plant; accept pull it back"],
    ], words: ["plant", "soil", "dry", "fill", "water", "pour", "wipe", "floor", "curtain", "light"],
    clue: { word: "fill", emoji: "💧", meaning: "Fill means put something into an empty space." }, success: "My plant has water and light. It can grow!", reward: "Plant Care Ribbon",
  },
  {
    slug: "door", beast: "Hazel Chipmunk", image: "hazel-chipmunk-v1", place: "Garden Gate", title: "Coming Inside", icon: "🚪",
    opening: "I am outside my friend's house. The door is closed. My friend is inside.", question: "How can I let my friend know?",
    choices: [["🚪", "Knock on the door", "Your friend can hear that.", true], ["🤫", "Stand there silently", "Your friend may not notice you.", false], ["🌳", "Hide behind a tree", "Your friend cannot see you there.", false]],
    turns: [
      ["My friend is inside. How can I make a sound at the door?", "Knock on it.", "Knock on the door.", "knock on door; accept ring the bell or call to friend"],
      ["My friend unlocked the door. It opens toward me. What should I do with the handle?", "Pull it.", "Pull the handle toward you.", "pull door or handle toward self to open; not push away"],
      ["The door is open. My friend says I can come in. Where should I go?", "Go inside.", "Go inside the house.", "go or walk inside house; accept come in"],
      ["I am inside. Cold wind is coming through the open door. What should I do?", "Close it.", "Close the door.", "close or shut door to keep wind out"],
    ], words: ["door", "friend", "inside", "outside", "knock", "pull", "handle", "open", "close", "wind"],
    clue: { word: "pull", emoji: "🚪", meaning: "Pull means move something toward you." }, success: "I am inside with my friend. The wind stays outside!", reward: "Friendly Visitor Ribbon",
  },
  {
    slug: "paint", beast: "Ink Tanuki", image: "ink-tanuki-v1", place: "Art Corner", title: "After Painting", icon: "🎨",
    opening: "I finished painting. My brush is covered in paint. There is clean water in a cup.", question: "How can I clean the brush?",
    choices: [["🛏️", "Rub it on the pillow", "That would put paint on the pillow.", false], ["💧", "Rinse it in the water", "The water can wash the paint off.", true], ["📦", "Hide it in a box", "The paint would stay on the brush.", false]],
    turns: [
      ["My brush still has paint on it. The water cup is ready. What should I do?", "Rinse it off.", "Rinse the brush in the water.", "wash or rinse paint off brush using water"],
      ["The brush is clean but wet. I have a clean cloth. What should I do next?", "Dry it.", "Dry the brush with the cloth.", "dry or wipe brush with cloth"],
      ["My brush is dry. Its place is in the brush pot. Tell me where to put it.", "Put it in the pot.", "Put the brush in the brush pot.", "put dry brush in brush pot; accept put it away"],
      ["The brush is away. My painting is still wet. Should I stack it now or wait?", "Wait for it to dry.", "Let the painting dry first.", "wait or let painting dry before stacking; not stack while wet"],
    ], words: ["paint", "brush", "rinse", "water", "wet", "dry", "cloth", "pot", "wait", "stack"],
    clue: { word: "wait", emoji: "⏳", meaning: "Wait means let some time pass before doing something." }, success: "My brush is clean. My painting can dry!", reward: "Careful Artist Ribbon",
  },
  {
    slug: "shoes", beast: "Rust Red Panda", image: "rust-red-panda-v1", place: "Boot Bench", title: "Ready for a Walk", icon: "👟",
    opening: "I want to walk outside. I am wearing socks, but my shoes are on the shelf.", question: "What should I do before going out?",
    choices: [["👟", "Put on my shoes", "Your feet will be ready for the path.", true], ["🧺", "Carry an empty basket", "Your feet still need shoes.", false], ["🧣", "Put a scarf on the shelf", "That does not cover your feet.", false]],
    turns: [
      ["The shoes are on the low shelf. I can reach them. How can I bring them to the bench?", "Take them down.", "Take the shoes down from the shelf.", "take or lift shoes off shelf and bring to bench"],
      ["My shoes are by the bench. I wobble when I stand on one foot. What should I do first?", "Sit down.", "Sit on the bench.", "sit down on bench to put shoes on safely"],
      ["I am sitting down. My shoes are beside my feet. What should I do with them?", "Put them on.", "Put on your shoes.", "put shoes on feet; accept wear them"],
      ["My shoes are on. The sticky straps are loose. How can I keep my shoes on?", "Fasten the straps.", "Press the straps down to fasten them.", "fasten close tighten or press down shoe straps; not leave loose"],
    ], words: ["shoes", "socks", "shelf", "bench", "feet", "sit", "on", "straps", "loose", "fasten"],
    clue: { word: "fasten", emoji: "👟", meaning: "Fasten means close or join something so it stays in place." }, success: "My shoes are snug. I am ready for a walk!", reward: "Ready Feet Ribbon",
  },
  {
    slug: "drink", beast: "Lilac Hippo", image: "lilac-hippo-v1", place: "Water Table", title: "A Drink for My Friend", icon: "🥤",
    opening: "My friend is thirsty. A jug of cool water and a clean empty cup are on the table.", question: "How can I help my friend?",
    choices: [["🪨", "Put stones in the cup", "Stones are not a drink.", false], ["💧", "Pour water into the cup", "Your friend can have a drink.", true], ["📚", "Cover the cup with a book", "The cup would still be empty.", false]],
    turns: [
      ["The clean cup is empty. I am holding the water jug. What should I do?", "Pour it in.", "Pour some water into the cup.", "pour water from jug into cup; not onto table"],
      ["The cup is nearly full. I am still pouring. What should I do now?", "Stop pouring.", "Stop pouring before the water spills.", "stop pouring or put jug down; not keep filling"],
      ["I stopped pouring. The cup is ready. My friend is sitting beside me. How can I give it to her?", "Pass it to her.", "Pass the cup to your friend.", "pass give or hand cup to friend"],
      ["My friend finished drinking. The empty cup needs washing. Where should I take it?", "To the sink.", "Take the empty cup to the sink.", "take cup to sink for washing; accept wash the cup"],
    ], words: ["friend", "thirsty", "jug", "cup", "water", "pour", "full", "stop", "pass", "sink"],
    clue: { word: "pour", emoji: "💧", meaning: "Pour means tip liquid from one container into another." }, success: "My friend had a drink. The cup is ready to wash!", reward: "Kind Drink Helper Ribbon",
  },
  {
    slug: "laundry", beast: "Cocoa Wombat", image: "cocoa-wombat-v1", place: "Laundry Nook", title: "Tidy Clothes", icon: "🧺",
    opening: "My shirt is muddy. A laundry basket is beside me. Clean shirts are in the drawer.", question: "Where should the muddy shirt go?",
    choices: [["🛏️", "On the clean pillow", "That would make the pillow muddy.", false], ["🗄️", "With the clean shirts", "Mud could get on the clean shirts.", false], ["🧺", "In the laundry basket", "It can go there until washing time.", true]],
    turns: [
      ["I am still wearing the muddy shirt. What should I do before putting it in the basket?", "Take it off.", "Take off the muddy shirt.", "remove or take off muddy shirt"],
      ["I took the shirt off. The laundry basket is open. Where should I put the shirt?", "Put it in.", "Put the muddy shirt in the laundry basket.", "put dirty shirt in laundry basket; not clean drawer"],
      ["I put on a clean shirt. Another clean, dry shirt is on the table. How can I make it small for the drawer?", "Fold it up.", "Fold the clean shirt.", "fold clean dry shirt for drawer; not crumple or dirty it"],
      ["The clean shirt is folded. Its drawer is open. Where should I put it?", "Put it away.", "Put the folded shirt in the drawer.", "put folded clean shirt in drawer; accept put it away"],
    ], words: ["shirt", "muddy", "clean", "basket", "off", "in", "dry", "fold", "drawer", "away"],
    clue: { word: "fold", emoji: "👕", meaning: "Fold means bend one part over another to make something smaller." }, success: "The dirty shirt is in the basket. The clean clothes are away!", reward: "Tidy Clothes Ribbon",
  },
] as const;

export const CULTIVATION_EVERYDAY_ACTION_QUESTS: CultivationQuest[] = scenes.map((s, index) => {
  const id = `cultivation-g1-everyday-${s.slug}`;
  return {
    id, grade: 1, order: 40 + index, title: `${s.beast}: ${s.title}`, location: s.place, beastName: s.beast,
    beastImage: `/assets/cultivation/${s.image}.png`, guideName: "Your guide", guideImage: "/assets/cultivation/little-sage-with-sword.png",
    opening: s.opening, choicePrompt: s.question,
    choices: s.choices.map(([emoji, label, response, correct]) => ({emoji, label, response, correct})),
    turns: s.turns.map(([prompt, short, full, meaning], i) => ({id: `${id}-turn-${i+1}`, prompt,
      goal: `Accept the meaning: ${meaning}. Accept understandable short phrases and synonyms. Do not require the exact hint. Reject silence, question repetition, unrelated actions and opposite actions.`,
      hints: {1: short, 2: full, 3: full}})),
    targetWords: [...s.words], successLine: s.success, reward: {name: s.reward, icon: s.icon},
  };
});
export const CULTIVATION_EVERYDAY_ACTION_CLUES: Record<string, CultivationWordClue> = Object.fromEntries(scenes.map(s => [`cultivation-g1-everyday-${s.slug}`, s.clue]));
