import {gameIconURL} from './gameIcons.mjs';
import {prepareHintNarration,hasHintNarration,playHintNarration,stopHintNarration,playSnowGuideChinese} from './hintNarration.mjs';
export const HINT_MIN_SECONDS = 16;
export const HINT_MAX_SECONDS = 32;
export const HINT_IMPORTANT_SECONDS = 24;

const importantHint = /\b(?:blocked|cannot|can't|unable|error|failed|invalid|not (?:a )?valid|not enough|try again|allow|complete[ds]?|finished|rescued|saved|safe|unlocked|reward|gift|won|victory|done)\b/i;
const cjkCharacters = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;

/** Allow a young reader time to finish a hint; return a bounded number of seconds. */
export function hintDuration(text, {important = false} = {}) {
  const content = String(text ?? '').trim();
  const characterCount = (content.match(cjkCharacters) || []).length;
  const wordCount = (content.replace(cjkCharacters, ' ').match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;
  const readingSeconds = Math.ceil(8 + wordCount * .75 + characterCount * .55);
  const minimum = important || importantHint.test(content) ? HINT_IMPORTANT_SECONDS : HINT_MIN_SECONDS;
  return Math.min(HINT_MAX_SECONDS, Math.max(minimum, readingSeconds));
}

/** Do not re-announce an unchanged live-region hint on every animation frame. */
const hintViews=new WeakMap(),hintGuides=new WeakMap();
export function childHint(text){
 return String(text).replace(/^Treasure received: (.+)! Backpack → Rare gear → Equip\.$/,'You got $1! Open My things.')
 .replace('Back on your island. Your treasure is in Backpack → Rare gear.','Your gift is in My things.')
 .replace(/^Plan ready\. Next: /,'Next: ').replace(/ to make a plan\.$/,'.')
 .replace('Your quest is done! Return to the entrance for your gift.','Go to the exit. Get your gift!')
 .replace('Gift collected. Explore or return to your island.','You have your gift! Explore or go home.')
 .replace('Snow Camp is safe. Follow the blue path. Find Ice Wolf and Snow King.','Follow the blue path.')
 .replace('Sky creature cleared! +1 crystal','You got one crystal!')
 .replace('Ride through the clouds. Watch for small flying creatures.','Fly in the clouds. Watch for monsters!');
}
export function hintPicture(text){
 const t=String(text).toLowerCase();
 if(/blocked|cannot|failed|not enough/.test(t))return '⚠';
 if(/gift|reward|won|collected/.test(t))return '🎁';
 if(/attack|monster|boss|fight|defeat/.test(t))return '⚔';
 if(/talk|friend|voice|rescue/.test(t))return '💬';
 if(/flower|garden|water/.test(t))return '🌼';
 if(/build|wood|place/.test(t))return '🔨';
 return '➜';
}
function mountHintGuide(host){
 const key=document.createElement('details');
 const title=document.createElement('summary');
 const island=host.matches('.stage');
 key.className=island?'child-symbol-key island-map-guide':'child-symbol-key';
 title.textContent=island?'Map signs':'? Map signs';
 let symbols;
 if(island){
  const mapIcon=document.createElement('img');
  mapIcon.src=gameIconURL('map');mapIcon.alt='';
  title.prepend(mapIcon);
  symbols=document.createElement('ul');
  symbols.className='map-guide-signs';
  for(const [art,mark,label] of [['chat','','Talk to a friend'],['attack','◆','Fight a monster'],['flag','!','Start a task'],['gift','✓','Get your gift']]){
   const card=document.createElement('li'),picture=document.createElement('div'),icon=document.createElement('img');
   icon.src=gameIconURL(art);icon.alt='';
   picture.className='map-guide-picture';picture.append(icon);
   if(mark){
    const badge=document.createElement('span');
    badge.textContent=mark;badge.setAttribute('aria-hidden','true');picture.append(badge);
   }
   const name=document.createElement('span');name.textContent=label;
   card.append(picture,name);symbols.append(card);
  }
 }else{
  symbols=document.createElement('p');
  symbols.textContent='💬 Talk to a friend\n◆ Fight a monster\n! Start a task\n✓ Get your gift';
  symbols.style.whiteSpace='pre-line';
 }
 const last=document.createElement('p'),replay=document.createElement('button');
 last.className='last-map-hint';
 replay.type='button';replay.textContent='🔊 Hear last hint';replay.disabled=true;
 const guide={last,replay,read:null};
 replay.onclick=event=>{event.stopPropagation();guide.read?.click();};
 if(host.matches('.snow-island')&&host.querySelector('header')){
  // The directions belong to the scene, but the glossary is optional help.
  const panel=document.createElement('div'),label=document.createElement('strong');
  title.textContent='Menu';label.textContent='Map signs';
  key.classList.add('snow-help-menu');panel.className='snow-help-panel';
  panel.append(label,symbols,last,replay);key.append(title,panel);host.querySelector('header').append(key);
  key.addEventListener('keydown',e=>{if(e.key==='Escape'&&key.open){e.preventDefault();key.open=false;title.focus();}});
 }else{key.append(title,symbols,last,replay);host.append(key);}
 hintGuides.set(host,guide);
 return guide;
}

export function setHintText(element, text) {
  if (!element) return false;
  const next = String(text ?? '');
  const eligible=element.matches?.('#toast,.realm-objective,.realm-feedback,.cave-hint,.snow-hint,[data-cave-voice]');
  if(eligible){
   let view=hintViews.get(element);
   if(view?.source===next)return false;
   const host=element.matches('[data-cave-voice]')?null:element.closest('.stage,.realm-overlay,.cave-overlay,.snow-island');
   const guide=host?(hintGuides.get(host)??mountHintGuide(host)):null;
   if(!view){
    const picture=document.createElement('span'),copy=document.createElement('span'),read=document.createElement('button');
    picture.setAttribute('aria-hidden','true');read.type='button';read.textContent='🔊';read.setAttribute('aria-label','Hear this hint again');
    element.classList.add('child-readable-hint');element.replaceChildren(picture,copy,read);
    view={picture,copy,read,text:''};hintViews.set(element,view);
    read.onclick=event=>{event.stopPropagation();if(view.playing){stopHintNarration();view.playing=false;read.textContent='🔊';return;}const words=view.text;void playHintNarration(words,state=>{if(view.text!==words)return;view.playing=state==='playing';read.textContent=view.playing?'■':'🔊';read.dataset.audioState=state;read.title=state==='error'?'Sound could not play. Tap to try again.':'Recorded AI voice · Microphone off';});};
    read.title='Recorded AI voice · Microphone off';
   }
   if(view.playing)stopHintNarration();
   view.text=childHint(next);view.source=next;view.copy.textContent=view.text;view.picture.textContent=hintPicture(next);
   if(element.matches('.snow-hint')&&view.text==='Follow the blue path.'){
    if(!view.zh){const btn=document.createElement('button');btn.type='button';btn.textContent='中文';btn.setAttribute('aria-label','聽中文指引');btn.onclick=()=>{if(view.zhPlaying){stopHintNarration();return;}playSnowGuideChinese(state=>{view.zhPlaying=state==='playing';btn.textContent=view.zhPlaying?'■':'中文';btn.title=state==='error'?'請再點一次':'聽中文指引';});};view.zh=btn;element.append(btn);}
    view.zh.hidden=false;
   }else if(view.zh){if(view.zhPlaying)stopHintNarration();view.zh.hidden=true;}
   view.playing=false;view.read.textContent='🔊';view.read.disabled=true;
   if(guide){guide.last.textContent=view.text;guide.read=view.read;guide.replay.disabled=true;}
   const expected=view.text;void prepareHintNarration().then(()=>{
    if(view.text!==expected)return;
    view.read.disabled=!hasHintNarration(expected);
    view.read.title=view.read.disabled?'No recording for this hint yet.':'Recorded AI voice · Microphone off';
    if(guide?.read===view.read)guide.replay.disabled=view.read.disabled;
   });
   return true;
  }
  if (element.textContent === next) return false;
  element.textContent = next;
  return true;
}
