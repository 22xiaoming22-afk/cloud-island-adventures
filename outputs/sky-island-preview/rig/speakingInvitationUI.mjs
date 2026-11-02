import {islandURL} from './siteRuntime.mjs';
import { CAVES } from '../cave/caveContent.mjs';
import { BUDDY_REQUESTS,SPEAKING_MOMENT_IDS,speakingMomentFriend } from '../cave/buddyRequestContent.mjs';
import { normalizeBuddyRequests } from './buddyRequests.mjs';
import {drawTaskMarker} from './taskMarker.mjs';
import { createSpeakingCadence, stepSpeakingCadence, speakingSafeWindow, deferSpeakingCadence, completeSpeakingCadence } from './speakingCadence.mjs';

const localPicture = value => typeof value === 'string' && /^\/assets\/cultivation\/[a-zA-Z0-9_/-]+\.(png|webp)$/.test(value) ? value : '';

export function invitationFriend(state = {}) {
 const next=invitationRequest(state,'spirit-cloud-fox');
 const fixed=next&&speakingMomentFriend(next.id);if(fixed)return fixed;
 const id = state.spiritParty?.follower || 'spirit-cloud-fox';
 if (typeof id !== 'string' || !/^spirit-[a-z0-9-]{1,90}$/.test(id)) return null;
 const known = state.backpack?.spirits?.find(friend => friend?.id === id)
  || (id === 'spirit-cloud-fox' ? { id, name: 'Cloud Fox', image: '/assets/cultivation/cloud-fox.png' } : null);
 if (!known || typeof known.name !== 'string' || !known.name.trim()) return null;
 return { id: known.id, name: known.name, image: localPicture(known.image)
  || localPicture(CAVES.find(cave => cave.spirit.id === known.id)?.spirit.image) };
}

export function invitationRequest(state = {},friendId) {
 const progress=normalizeBuddyRequests(state.buddyRequests);
 if(progress.active||typeof friendId!=='string'||!/^(spirit|island)-[a-z0-9-]{1,90}$/.test(friendId))return null;
 const available=SPEAKING_MOMENT_IDS.filter(id=>!progress.momentsDone?.includes(id)&&!progress.momentRecent?.includes(id));
 const pool=available.length?available:SPEAKING_MOMENT_IDS.filter(id=>!progress.momentRecent?.includes(id));
 const cycle=(progress.momentCycle||0)+(progress.momentsDone?.length===SPEAKING_MOMENT_IDS.length?1:0);
 const rank=id=>{let n=2166136261;for(const char of `${cycle}:${id}`)n=Math.imul(n^char.charCodeAt(0),16777619);return n>>>0;};
 if(cycle)pool.sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b));
 // Stable across redraws and reloads; a new cycle starts away from recent scenes.
 const next=pool[0];
 return BUDDY_REQUESTS.find(r=>r.id===next)||null;
}

// A quiet sidebar invitation only. Its explicit button reveals an existing
// fixed friend request; that request's own Talk button remains the voice gate.
export function mountSpeakingInvitation({ getState, getContext, choose, onChoose = () => {},onInvite=()=>{},preview=false,getSpeakingAllowed=()=>true }) {
 const link = document.createElement('link');
 link.rel = 'stylesheet';link.href = islandURL('/speaking-invitation.css');document.head.append(link);
 const card = document.createElement('section');card.className = 'speaking-invitation';card.hidden = true;
 card.setAttribute('aria-label', 'A little help for your friend');
 card.innerHTML = '<img alt="" hidden><div><small>! A NEW LITTLE TASK</small><h3></h3><p></p><div class="speaking-invitation-actions"><button type="button" data-see>See my friend</button><button type="button" data-later>Later</button></div></div>';
 document.querySelector('#panel-adventure').prepend(card);
 const title = card.querySelector('h3'),text = card.querySelector('p'),image = card.querySelector('img');
 let state = createSpeakingCadence(getContext().sessionKey),selected = null,last = '';
 const contextNow = () => {
  const context = getContext(),world = getState();
  return { ...context,taskActive: context.taskActive || !!world.buddyRequests?.active || !!world.islandTasks?.active };
 };

 function update(dt = 0) {
  if(!getSpeakingAllowed()){card.hidden=true;selected=null;return;}
  const context = contextNow(),wasVisible=!card.hidden;state = stepSpeakingCadence(state, dt, context);
  if (!state.visible) { card.hidden = true;selected = null;return; }
  const world = getState(),friend = invitationFriend(world),request = invitationRequest(world,friend?.id);
  card.hidden = !state.visible || !friend || !request;
  if (card.hidden) { selected = null;return; }
  if(!wasVisible)onInvite();
  selected = { id: request.id, friend: friend.id, sessionKey: state.sessionKey };
  const signature = request.id + '|' + friend.id + '|' + friend.name + '|' + friend.image;
  if (signature === last) return;last = signature;
  title.textContent = friend.name;text.textContent = request.opening;
  image.hidden = !friend.image;if (friend.image) { image.src = friend.image;image.alt = friend.name; }
 }

 function later() { state = deferSpeakingCadence(state);card.hidden = true;selected = null; }
 card.querySelector('[data-later]').onclick = later;
 card.querySelector('[data-see]').onclick = () => {
  if(!getSpeakingAllowed())return;
  const context = contextNow(),world = getState(),friend = invitationFriend(world),request = invitationRequest(world,friend?.id);
  if (!selected || card.hidden || !speakingSafeWindow(context) || context.sessionKey !== selected.sessionKey || friend?.id !== selected.friend || request?.id !== selected.id) {
   update();return;
  }
  if (choose({ id: selected.id, friend: selected.friend }) === false) { update();return; }
  later();onChoose();
 };

 return {
  update,visible: () => !card.hidden,
  defer: later,
  completed() { state = completeSpeakingCadence(state);card.hidden = true;selected = null; },
  reset() { state = createSpeakingCadence(getContext().sessionKey);card.hidden = true;selected = null;last = ''; },
  inspect: () => ({ ...state }),
  previewDue(){if(!preview)return false;state={...state,elapsed:480,deferred:0,quiet:1.5};update(0);return true;},
  draw(c,point,z,time=0){if(card.hidden)return;const s=getState();drawTaskMarker(c,point(s.fox.x,s.fox.y),z,{label:'New task!',near:true,time});},
  hit(mx,my,point,z){if(card.hidden)return false;const s=getState(),p=point(s.fox.x,s.fox.y);if(Math.abs(mx-p.x)<65*z&&my>p.y-150*z&&my<p.y+22*z){card.querySelector('[data-see]').onclick();return true;}return false;},
 };
}
