import source from './questionReview.generated.json';
import {reviewedChoices, reviewedLine, reviewedOpening} from './questionRevisions';

// The parent review tools show the same edits as the playable missions.
const reviewedInventory = {
  ...source,
  scenes: source.scenes.map(scene => ({
    ...scene,
    choices: scene.choices.map(choice => ({
      ...choice, opening: reviewedOpening(choice.id, choice.opening),
      choices: reviewedChoices(choice.id, choice.choices),
    })),
    turns: scene.turns.map(turn => ({
      ...turn, opening: reviewedOpening(turn.id, turn.opening), prompt: reviewedLine(turn.prompt),
      models: {1: reviewedLine(turn.models[1]), 2: reviewedLine(turn.models[2]), 3: reviewedLine(turn.models[3])},
    })),
  })),
};
export default reviewedInventory;
