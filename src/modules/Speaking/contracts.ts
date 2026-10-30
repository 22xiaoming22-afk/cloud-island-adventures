/** World-neutral learning contracts. No character catalogue or lesson bank imports. */
export type Difficulty = 1 | 2 | 3;
export type GrammarFocus = "none" | "past_tense" | "pronouns";
export type SpeechSound = "th" | "r" | "l";
export type MissionTurn = { id: string; prompt: string; goal: string; hints: Record<Difficulty, string> };
