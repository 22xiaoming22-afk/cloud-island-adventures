import {REALMS, normalizeRealmProgress} from './realmState.mjs';
import {REALM_FRIENDS} from '../cave/realmContent.mjs';

const ENTRANCE = {x:3, y:17};

function isNear(hero, target, distance = 1.6) {
  return Number.isFinite(hero?.x) && Number.isFinite(hero?.y) &&
    Math.hypot(hero.x - target.x, hero.y - target.y) <= distance;
}

function workNavigationLabel(id, step) {
  if (id === 'waterfall-garden') return step === 0 ? 'Go to the water' : 'Go to the garden';
  if (id === 'sky-seals') return 'Find the ' + ['sun', 'moon', 'star'][step] + ' stone';
  return 'Follow the trail';
}

// Read-only UI guidance. Looking at a task must not create a run, advance a
// physical step, start a conversation, or award a gift in any save slot.
export function realmGuidance(state, id, hero) {
  const realm = REALMS.find(item => item.id === id);
  if (!realm) return null;
  const progress = normalizeRealmProgress(state?.realmProgress);
  const run = progress.runs[id];
  const phase = progress.done.includes(id) ? 'done' : run?.phase || 'talk';
  const step = run?.step || 0;
  const target = {...(phase === 'talk' ? realm.goals[0] :
    phase === 'work' ? realm.goals[step] : ENTRANCE)};
  const near = isNear(hero, target, phase === 'ready' ? 1.8 : 1.6);
  const guidance = {phase, step, target, near};

  if (phase === 'talk') {
    const friend = REALM_FRIENDS[id].name;
    return {...guidance, message:'Talk to ' + friend + ' to make a plan.',
      actionLabel:(near ? 'Talk to ' : 'Find ') + friend,
      actionKind:near ? 'talk' : 'navigateToFriend'};
  }
  if (phase === 'work') {
    const seal = id === 'sky-seals' && near;
    return {...guidance, message:'Plan ready. Next: ' + realm.steps[step],
      actionLabel:near ? realm.buttons[step] : workNavigationLabel(id, step),
      actionKind:near ? seal ? 'seal' : 'work' : 'navigate',
      ...(seal ? {index:step} : {})};
  }
  if (phase === 'ready') {
    return {...guidance, message:'Your quest is done! Return to the entrance for your gift.',
      actionLabel:near ? 'Get my gift' : 'Back to entrance',
      actionKind:near ? 'claim' : 'navigate'};
  }
  return {...guidance, message:'Gift collected. Explore or return to your island.',
    actionLabel:near ? 'Back to island' : 'Find exit',
    actionKind:near ? 'exit' : 'navigate'};
}
