import type {CultivationTurn} from './cultivationContent';

export const GUIDED_ART={fox:'/assets/cultivation/guided-adventure/fox-idle-v2.png',actions:'/assets/cultivation/guided-adventure/fox-actions-v2.png',props:'/assets/cultivation/guided-adventure/props-v1.png',background:'/assets/cultivation/scenes/grove-v1.png'};
export const GUIDED_FRIEND={id:'spirit-cloud-fox',name:'Cloud Fox',image:'/assets/cultivation/cloud-fox.png'};
export const GUIDED_PROPS=[{id:'apple',name:'Apple',cell:0},{id:'jug',name:'Water jug',cell:1},{id:'ball',name:'Ball',cell:2},{id:'empty',name:'Empty cup',cell:3},{id:'drink',name:'Water',cell:4},{id:'blanket',name:'Blanket',cell:5}];
export const GUIDED_LESSONS=[
 {id:'guided-hello',name:'Hello, friend',x:7,y:9,to:{x:7,y:9},kind:'hello',emotion:0,phrase:'Hello, friend.',opening:'Cloud Fox waves to you.',prompt:'Say hello to your friend.',goal:'greet the visible friend; accept hello, hi, hey, hello friend, hi Fox, or another understandable greeting. A short greeting is meaningful, not random words.',action:'Wave to your friend.',cue:'Tap your friend.',thanks:"Hello! Let's play.",clue:'Say hello to your friend.',words:['hello','friend','hi'],choices:['friend'],correct:'friend'},
 {id:'guided-snack',name:'A little picnic',x:7,y:9,to:{x:7,y:9},kind:'snack',emotion:1,phrase:'Here you go.',opening:'Cloud Fox is hungry. An apple is ready.',prompt:'Give your friend the apple.',goal:'offer or hand the selected apple to the hungry friend. Accept here you go, for you, have an apple, here is an apple, an understandable food offer, or a short meaningful apple offer. The visible selected apple supplies the object for here you go. Reject asking the friend for food, refusing food, unrelated statements, and repeating the instruction.',action:'Give your friend the apple.',cue:'Tap the apple.',thanks:'Thank you. That was tasty!',clue:'Find something to eat.',words:['here','you','go','apple','hungry'],choices:['ball','apple','blanket'],correct:'apple'},
{id:'guided-water',name:'A cool drink',x:7,y:9,to:{x:7,y:9},kind:'water',emotion:2,phrase:'Have some water.',opening:'Cloud Fox is thirsty. Clean water is in the jug.',prompt:'Offer your friend some water.',goal:'offer the thirsty friend clean drinking water from the visible jug. Accept have some water, here is water, water for you, here you go, or an understandable short offer. Reject requesting water for yourself, refusing water, lake water, unrelated speech, silence, and repeating the instruction.',action:'Pour some water.',cue:'Tap the water jug.',thanks:'Thank you. I feel better.',clue:'Find clean drinking water.',words:['water','please','drink','thirsty'],choices:['blanket','ball','jug'],correct:'jug'},
] as const;
export type GuidedLesson=typeof GUIDED_LESSONS[number];
export type GuidedPhase='watch'|'choose'|'model'|'speak'|'action'|'celebrate';
export type GuidedStats={attempts:number;assisted:number;independent:number};
export type GuidedActive={id:string;phase:GuidedPhase;choice:string;assisted:boolean;attemptIds:string[]};
export type GuidedProgress={version:1;chosen:boolean;mode:'guided'|'explore';done:string[];active:GuidedActive|null;stats:Record<string,GuidedStats>};
const phases:GuidedPhase[]=['watch','choose','model','speak','action','celebrate'];
const count=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0?Math.min(1e6,v):0;
export const guidedLesson=(id:string)=>GUIDED_LESSONS.find(l=>l.id===id)||null;
export function normalizeGuided(value:unknown=null,legacy=false):GuidedProgress{
 const raw=(value&&typeof value==='object'?value:{}) as Partial<GuidedProgress>,done:string[]=GUIDED_LESSONS.filter(l=>Array.isArray(raw.done)&&raw.done.includes(l.id)).map(l=>l.id),stats:Record<string,GuidedStats>={};
 for(const l of GUIDED_LESSONS){const v=raw.stats?.[l.id];stats[l.id]={attempts:count(v?.attempts),assisted:count(v?.assisted),independent:count(v?.independent)};}
 const a=raw.active,lesson=a&&guidedLesson(a.id);let active:GuidedActive|null=null;
 if(lesson&&a&&phases.includes(a.phase)){const phase=a.phase==='celebrate'&&!done.includes(a.id)?'watch':a.phase,choice=(lesson.choices as readonly string[]).includes(a.choice)?a.choice:'';active={id:lesson.id,phase:!choice&&['model','speak','action'].includes(phase)?'choose':phase,choice,assisted:a.assisted===true,attemptIds:Array.isArray(a.attemptIds)?[...new Set(a.attemptIds.filter(v=>typeof v==='string'&&v.length<=100))].slice(-30):[]};}
 return{version:1,chosen:legacy||raw.chosen===true,mode:raw.mode==='guided'?'guided':'explore',done,active,stats};
}
export type GuidedEvent={type:'mode';mode:'guided'|'explore'}|{type:'start';id?:string}|{type:'watch'}|{type:'choose';choice:string}|{type:'model';finished:boolean}|{type:'attempt';id:string}|{type:'spoken';assisted:boolean}|{type:'finish'};
export function reduceGuided(value:unknown,event:GuidedEvent):GuidedProgress{
 const p=normalizeGuided(value);
 if(event.type==='mode')return{...p,chosen:true,mode:event.mode};
 if(event.type==='start'){
  const id=event.id||GUIDED_LESSONS.find(l=>!p.done.includes(l.id))?.id||GUIDED_LESSONS[0].id,index=GUIDED_LESSONS.findIndex(l=>l.id===id);
  if(index<0||GUIDED_LESSONS.slice(0,index).some(l=>!p.done.includes(l.id)))return p;
  if(p.active?.id===id&&p.active.phase!=='celebrate')return p;
  return{...p,active:{id,phase:'watch',choice:'',assisted:false,attemptIds:[]}};
 }
 const a=p.active,l=a&&guidedLesson(a.id);if(!a||!l)return p;
 if(event.type==='watch'&&a.phase==='watch')return{...p,active:{...a,phase:'choose'}};
 if(event.type==='choose'&&a.phase==='choose'&&event.choice===l.correct)return{...p,active:{...a,choice:event.choice,phase:p.done.includes(l.id)?'speak':'model'}};
 if(event.type==='model'&&['model','speak'].includes(a.phase))return{...p,active:{...a,assisted:true,phase:event.finished?'speak':a.phase}};
 if(event.type==='attempt'&&a.phase==='speak'&&event.id.length<=100&&!a.attemptIds.includes(event.id)){const stats={...p.stats,[l.id]:{...p.stats[l.id],attempts:Math.min(1e6,p.stats[l.id].attempts+1)}};return{...p,stats,active:{...a,attemptIds:[...a.attemptIds,event.id].slice(-30)}};}
 if(event.type==='spoken'&&a.phase==='speak'){const assisted=a.assisted||event.assisted,old=p.stats[l.id],stats={...p.stats,[l.id]:{...old,[assisted?'assisted':'independent']:Math.min(1e6,old[assisted?'assisted':'independent']+1)}};return{...p,stats,active:{...a,phase:'action',assisted}};}
 if(event.type==='finish'&&a.phase==='action')return{...p,done:[...new Set([...p.done,l.id])],active:{...a,phase:'celebrate'}};
 return p;
}
export function guidedHelpQuest(id:string,grade:number){
 const lesson=guidedLesson(id);if(!lesson||![1,2,3].includes(grade))return null;
 const turn:CultivationTurn={id:`help-${id}-g${grade}-1`,prompt:lesson.prompt,goal:lesson.goal,hints:{1:lesson.phrase,2:lesson.phrase,3:lesson.phrase}};
 return{id:`cultivation-help-${id}-g${grade}`,opening:lesson.opening,targetWords:[...lesson.words],recordingPolicy:'hybrid' as const,turns:[turn]};
}
export const GUIDED_SPEECH=[...new Set([...GUIDED_LESSONS.flatMap(l=>[l.opening,l.prompt,l.phrase,l.action,l.cue,l.thanks,l.clue]),'Listen first. Then you can try.','Your turn.',"Let's try together.","Let's play together.",'Explore on your own.'])];
