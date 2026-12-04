import revisions from './questionRevisions.json';
import type {CultivationChoice, CultivationTurn} from './cultivationContent';
import {keepAuthoredChoiceOrder} from '../UI/orderChoices';

const choicePlans: Record<string, [string[], number]> = revisions.options as unknown as Record<string, [string[], number]>;
const openings: Record<string, string> = revisions.openings;
const contractions = Object.entries(revisions.contractions);
const reviewWords: Record<string, string> = revisions.reviewWords;

export function reviewedChoiceId(scene: string, firstLevel: number) {
  const id = `choice-${scene}-${firstLevel}`;
  return Object.hasOwn(choicePlans,id) ? id : `choice-${scene}-1`;
}

export function reviewedLine(text: string) {
  return contractions.reduce((line, [before, after]) => line.replaceAll(before, after), text);
}

export function reviewedOpening(id: string, fallback: string) {
  return openings[id] ?? reviewedLine(fallback);
}

export function levelOneReviewWord(turnId: string) {
  return reviewWords[turnId];
}

export function reviewedChoices(id: string, original: CultivationChoice[]) {
  const plan = choicePlans[id];
  if (!plan) return original;
  const [labels, answer] = plan;
  return keepAuthoredChoiceOrder(labels.map((label, index) => {
    const correct = index === answer;
    const previous = original.find(choice => choice.label.toLowerCase() === label.toLowerCase() && choice.correct === correct)
      ?? (correct ? original.find(choice => choice.correct) : undefined);
    return {label, correct, emoji: previous?.emoji ?? '', response: previous?.response ?? 'Look at the clue. Try again!'};
  }));
}

export function reviewedTurn(turn: CultivationTurn): CultivationTurn {
  return {...turn, prompt: reviewedLine(turn.prompt), hints: {
    1: reviewedLine(turn.hints[1]), 2: reviewedLine(turn.hints[2]), 3: reviewedLine(turn.hints[3]),
  }};
}
