import {TRAIL_REVIEW_CATALOG as catalog} from './trailReviewCatalog.mjs';
export const REVIEW_TIMING=Object.freeze({first:300,wrong:90,correct:600,teach:300,wave:22,invite:45,idle:2,quiet:1.2});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const int=(x,cap)=>Number.isSafeInteger(x)&&x>0?Math.min(cap,x):0;
const seconds=x=>Number.isFinite(x)&&x>=0?Math.min(x,1e9):0;
const own=(obj,key)=>Object.hasOwn(obj,key);

// Only bounded counts of known Trail words, never raw question answers.
export function normalizeTrailExposure(raw){
 const out={words:{},sentences:[]};
 for(const [word,n] of Object.entries(object(raw?.words)))if(own(catalog.words,word)&&int(n,2))out.words[word]=int(n,2);
 if(Array.isArray(raw?.sentences))out.sentences=Object.keys(catalog.sentences).filter(word=>raw.sentences.includes(word));
 return out;
}
export function normalizeTrailReview(raw){
 const rows={};
 for(const [word,row] of Object.entries(object(raw?.rows)))if(own(catalog.words,word)&&row&&typeof row==='object')
  rows[word]={seen:int(row.seen,2),right:int(row.right,1000),miss:int(row.miss,1000),due:seconds(row.due),review:row.review===true};
 return {version:1,elapsed:seconds(raw?.elapsed),next:raw?.next===undefined?REVIEW_TIMING.first:seconds(raw.next),rows};
}
export const exposureCount=(state,trail,word)=>Math.min(2,(state.rows[word]?.seen||0)+(trail.words[word]||0));

export function chooseTrailReview(state,trail,{asked=[],introduced=false,rng=Math.random}={}){
 const options=Object.keys(catalog.words).filter(word=>!asked.includes(word)&&exposureCount(state,trail,word)>0);
 const ready=options.filter(word=>{
  const row=state.rows[word];
  return exposureCount(state,trail,word)>=2&&(row?.due||0)<=state.elapsed;
 }).sort((a,b)=>Number(state.rows[b]?.review||false)-Number(state.rows[a]?.review||false)||(state.rows[a]?.due||0)-(state.rows[b]?.due||0));
 const teaching=!introduced?catalog.starter.find(word=>!asked.includes(word)&&exposureCount(state,trail,word)<2&&(state.rows[word]?.due||0)<=state.elapsed):null;
 const word=ready[0]??teaching;
 if(!word)return null;
 const intro=!ready.length;
 return reviewQuestion(state,trail,word,options,!ready.length,rng);
}

function reviewQuestion(state,trail,word,options,intro,rng){
 const near=catalog.groups.find(group=>group.includes(word))||catalog.starter;
 const alternatives=[...new Set([...near,...options,...catalog.starter])].filter(w=>w!==word&&own(catalog.words,w));
 const familiar=alternatives.filter(w=>exposureCount(state,trail,w)>0);
 const optionsCount=intro?2:3;
 const choices=[...familiar,...alternatives.filter(w=>!familiar.includes(w))].slice(0,optionsCount-1);
 choices.splice(Math.min(choices.length,Math.floor(rng()*(choices.length+1))),0,word);
 const line=catalog.sentences[word],canHearSentence=!intro&&state.rows[word]?.right>0&&trail.sentences.includes(word)&&line?.words.every(w=>exposureCount(state,trail,w)>=2);
 const sentence=canHearSentence&&state.rows[word].right%2===1?line:null;
 return {word,choices,intro,sentence,audio:sentence?.audio??catalog.words[word].audio};
}

// Unlock groups in story order using words first taught in each group.
function chestWordGroups(){
 const introduced=new Set();
 return catalog.groups.map(group=>group.filter(word=>{
  if(introduced.has(word))return false;
  introduced.add(word);
  return true;
 })).filter(group=>group.length);
}
const chestGroups=chestWordGroups();

function chestQuestions(state,trail,asked){
 const learned=word=>(trail.words[word]||0)>=2||(state.rows[word]?.right||0)>0;
 const level=chestGroups.findIndex(group=>group.filter(learned).length<Math.min(3,group.length));
 const available=chestGroups.slice(0,level===-1?chestGroups.length:level+1).reverse().flat();
 const rows=[];
 while(asked.length+rows.length<3){
  const excluded=[...asked,...rows.map(row=>row.word)];
  const due=chooseTrailReview(state,trail,{asked:excluded,introduced:true});
  if(due){rows.push(due);continue;}
  const remaining=available.filter(word=>!excluded.includes(word));
  // A chest is always playable, even when its familiar words are on cooldown.
  const word=remaining.find(word=>!learned(word))??remaining.sort((a,b)=>(state.rows[a]?.due||0)-(state.rows[b]?.due||0))[0];
  if(!word)return [];
  rows.push(reviewQuestion(state,trail,word,available,exposureCount(state,trail,word)===0,Math.random));
 }
 return rows;
}

export function pickupQuestions(state,trail,kind,already=[]){
 if(kind==='chest')return chestQuestions(state,trail,already);
 const row=chooseTrailReview(state,trail,{asked:already});
 return row?[row]:[];
}

export function recordTrailReview(state,question,choice,{retried=false,night=false,pickup=false}={}){
 if(!question.choices.includes(choice))return null;
 const {word,intro}=question,correct=choice===word;
 const row=state.rows[word]??={seen:0,right:0,miss:0,due:0,review:false};
 if(intro){
  if(pickup&&!correct)return {done:false,correct,intro:true,reward:null};
  row.seen=Math.min(2,row.seen+1);row.due=state.elapsed+REVIEW_TIMING.teach;
  return {done:true,correct,intro:true,reward:null};
 }
 if(!correct){
  if(!retried)row.miss=int(row.miss+1,1000);
  row.review=true;row.due=state.elapsed+REVIEW_TIMING.wrong;
  state.next=Math.min(state.next,state.elapsed+REVIEW_TIMING.wrong);
  return {done:false,correct,reward:null};
 }
 row.right=int(row.right+1,1000);row.review=retried;row.due=state.elapsed+(retried?REVIEW_TIMING.wrong:REVIEW_TIMING.correct);
 const resource=night?'heart':word==='stone'?'stone':word==='apple'?'apple':'wood';
 return {done:true,correct,reward:{resource,amount:night?1:resource==='apple'?(retried?1:2):(retried?2:4)}};
}

export function applyTrailReward(state,reward,maxHp){
 if(!reward)return 0;
 if(reward.resource==='heart'){
  const amount=Math.min(reward.amount,Math.max(0,maxHp-state.hp));
  state.hp+=amount;return amount;
 }
 const count=seconds(state.materials[reward.resource]),amount=Math.min(reward.amount,1e9-count);
 state.materials[reward.resource]=count+amount;return amount;
}

export function newReviewInvitation(){return {waiting:0,idle:0,quiet:0,offered:false,stage:'hidden'};}
export function stepReviewInvitation(previous,dt,{due=false,active=false,safe=false,idle=false,moment=false}={}){
 if(!due)return newReviewInvitation();
 const next={...previous},step=Math.min(.1,seconds(dt));
 if(!active||!safe)return {...next,idle:0,quiet:0,stage:'hidden'};
 next.quiet+=step;next.idle=idle?next.idle+step:0;
 if(next.quiet<REVIEW_TIMING.quiet)return {...next,stage:'hidden'};
 if(!next.offered&&(moment||next.idle>=REVIEW_TIMING.idle))next.offered=true;
 if(!next.offered)return {...next,stage:'hidden'};
 next.waiting+=step;
 next.stage=next.waiting>=REVIEW_TIMING.invite&&next.idle>=REVIEW_TIMING.idle?'start':next.waiting>=REVIEW_TIMING.wave?'wave':'corner';
 return next;
}
