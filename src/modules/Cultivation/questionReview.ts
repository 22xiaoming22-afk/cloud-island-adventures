import bridgeSpeaking from './bridgeSpeaking.json';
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
    turns: scene.turns.flatMap(turn => {
      const entry=(bridgeSpeaking as Record<string,{prompt:string;example:string}>)[turn.prompt];
      const transition=turn.levels.includes(1)&&turn.id.endsWith('-level-1')&&entry?[{
        ...turn,id:turn.id.replace(/-level-1$/,'-level-2a'),levels:[2.5],prompt:entry.prompt,
        goal:turn.goal,opening:reviewedOpening(turn.id,turn.opening),models:{1:entry.example,2:entry.example,3:entry.example},
      }]:[];
      return [{
      ...turn, opening: reviewedOpening(turn.id, turn.opening), prompt: turn.id==='help-moment-puddle-g1-1-level-1'?'What can we step on to keep our socks dry?':reviewedLine(turn.prompt),
      models: {1: reviewedLine(turn.models[1]), 2: reviewedLine(turn.models[2]), 3: reviewedLine(turn.models[3])},
    },...transition];
    }),
  })),
};
export default reviewedInventory;
