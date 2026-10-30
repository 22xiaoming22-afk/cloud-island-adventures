import {GUIDED_ART,GUIDED_PROPS,type GuidedLesson} from './guidedAdventure';
const shapes:Record<string,string>={
 sound:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mic:'<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
 check:'<path d="m4 12 5 5L20 6"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 play:'<path d="m8 4 13 8-13 8V4Z"/>',help:'<path d="M9 18h6m-5 3h4M8 14a7 7 0 1 1 8 0l-1 2H9l-1-2Z"/>',
 hand:'<path d="M9 12V4a2 2 0 0 1 4 0v7m0-2a2 2 0 0 1 3 2v1m0-1a2 2 0 0 1 3 2v1m0-1a2 2 0 0 1 3 2v2c0 4-3 6-7 6-3 0-5-2-7-4l-3-4a2 2 0 0 1 3-2l1 1Z"/>',
 drop:'<path d="M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13Z"/>',
 wave:'<path d="M8 13V6a2 2 0 0 1 3 0v6-8a2 2 0 0 1 3 0v8-6a2 2 0 0 1 3 0v7-3a2 2 0 0 1 3 0v5c0 4-2 7-6 7-3 0-5-2-7-4l-3-4a2 2 0 0 1 3-2l1 1ZM2 5l2 2m16-4 2-2"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
};
export function guidedIcon(name:string){return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shapes[name]||shapes.play}</svg>`;}
export function guidedProp(id:string,className=''){const p=GUIDED_PROPS.find(v=>v.id===id);if(!p)return '';return `<span class="guided-prop ${className}" role="img" aria-label="${p.name}" style="--prop-x:${p.cell%3*50}%;--prop-y:${p.cell>=3?100:0}%"></span>`;}
export function guidedScene(lesson:GuidedLesson,phase:string){const happy=phase==='celebrate',emotion=lesson.emotion,need=lesson.kind==='hello'?guidedIcon('wave'):guidedProp(lesson.kind==='snack'?'apple':'empty'),row=lesson.kind==='hello'?0:lesson.kind==='snack'?1:2;
return `<div class="guided-stage" data-kind="${lesson.kind}" data-phase="${phase}" ${happy?'data-action-state="finished" data-received="true"':''} style="--action-x:${happy&&row?100:0}%;--action-y:${row*50}%" aria-label="${lesson.opening}"><div class="guided-clearing"></div><div class="guided-need" aria-hidden="true">${happy?guidedIcon('check'):need}</div><div class="guided-friend-ring"></div><div class="guided-fox-sprite" data-emotion="${emotion}" role="img" aria-label="Cloud Fox ${happy?'happy':lesson.kind==='snack'?'hungry':lesson.kind==='water'?'thirsty':'waving'}" style="--fox-x:${emotion*100/3}%"></div><div class="guided-action-actor" aria-hidden="true"></div><div class="guided-delivery" aria-hidden="true">${lesson.kind==='hello'?'':guidedProp(lesson.kind==='snack'?'apple':'jug')}</div>${lesson.kind==='water'?'<div class="guided-water-stream" aria-hidden="true"></div>':''}<span class="guided-sparkles" aria-hidden="true">✦　✧　✦</span></div>`;
}
export const guidedAssetPaths=()=>[...Object.values(GUIDED_ART)];
