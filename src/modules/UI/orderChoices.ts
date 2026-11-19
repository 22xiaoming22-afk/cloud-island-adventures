type Choice = { correct: boolean };
const reviewedOrders = new WeakSet<Choice[]>();

export function keepAuthoredChoiceOrder<T extends Choice>(choices: T[]): T[] {
  reviewedOrders.add(choices);
  return choices;
}

/**
 * Keeps a quest's authored choices intact while putting its correct answer in a
 * predictable-but-varied position. This prevents a child from learning that
 * the first button is always right.
 */
export function orderChoices<T extends Choice>(questId: string, choices: T[]): T[] {
  if (reviewedOrders.has(choices)) return choices;
  const correctIndex = choices.findIndex((choice) => choice.correct);
  if (choices.length < 2 || correctIndex < 0) return choices;

  const hash = Array.from(questId).reduce((total, character) => total + character.charCodeAt(0), 0);
  // Choose one of positions 2–4 (when available), never position 1.
  const targetIndex = (hash % (choices.length - 1)) + 1;
  const shift = (targetIndex - correctIndex + choices.length) % choices.length;

  return choices.map((_, outputIndex) => choices[(outputIndex - shift + choices.length) % choices.length]);
}
