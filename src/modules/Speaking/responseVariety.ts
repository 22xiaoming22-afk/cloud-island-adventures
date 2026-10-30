const PRAISE = [
  "Let's try your plan.",
  "I can try that!",
  "Let's do that together.",
  "Now I know what to try.",
  "Come along with me.",
  "I see what you mean.",
  "Let's take the next step.",
  "I'm ready to help too.",
];

const RETRY = [
  "Let's look for a clue.",
  "Try the helpful idea.",
  "Listen to what I need.",
  "Think about the rescue.",
  "Let's try that one again.",
  "Use the scene to help.",
];

let praiseIndex = 0;
let retryIndex = 0;

const positiveWords = /\b(great|good job|good work|nice job|nice work|nice talking|awesome|excellent|perfect|correct|amazing|well done)\b/i;
const historyKey='adventure.voice-reactions.v1';
let recent:string[]=[];
const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
function history(){try{if(typeof window!=='undefined'){const value=JSON.parse(window.localStorage.getItem(historyKey)||'[]');if(Array.isArray(value))recent=value.filter(v=>typeof v==='string'&&v.length<=100).slice(-6);}}catch{}return recent;}
function remember(reply:string){recent=[...recent,normalize(reply)].slice(-6);try{if(typeof window!=='undefined')window.localStorage.setItem(historyKey,JSON.stringify(recent));}catch{}return reply;}
export function naturalCoaching(value:unknown,correct:boolean,hint:string,reply:string){const text=typeof value==='string'?value.trim().slice(0,100):'';return text&&!positiveWords.test(text)&&normalize(text)!==normalize(reply)?text:correct?'':`Try: ${hint}`;}

function next(items: string[], kind: "praise" | "retry", previous: string): string {
  const index = kind === "praise" ? praiseIndex++ : retryIndex++;
  const candidate = items[index % items.length];
  return candidate.toLowerCase() === previous.trim().toLowerCase()
    ? items[(index + 1) % items.length]
    : candidate;
}

export function variedReaction(requested: unknown, correct: boolean, previous: string,context='',phase:'answer'|'transition'|'complete'='answer'): string {
  const reply = typeof requested === "string" ? requested.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  const seen=history(),blocked=new Set([...seen,normalize(previous)]);
  if (reply && !blocked.has(normalize(reply)) && !positiveWords.test(reply)) return remember(reply);
  const scene=/\bsafe|danger|deep|careful\b/i.test(context)?["Let's stay safe together.","We can take it slowly."]:/\bwater|thirsty|drink|flowers?\b/i.test(context)?["Let's find some water.","Water will help."]:/\blost|path|follow\b/i.test(context)?["Let's follow the path together.","Stay close to me."]:[];
  const items=!correct?RETRY:phase==='complete'?["Thank you for staying with me!","I'm glad you came along.","That was a little adventure!","We can explore again sometime.","See you on our next adventure!","I liked being here with you.","Let's head back together.","You stayed with me. Thank you!"]:phase==='transition'?["Listen to the next part.","Here's what happens next.","There's more to our story.","Let's hear the next part.","The story continues.","Listen to what happens now.","One more part to hear."]:[...scene,...PRAISE];
  let choices=items.filter(text=>!blocked.has(normalize(text)));
  if(!choices.length)choices=items.filter(text=>![normalize(previous),...seen.slice(-2)].includes(normalize(text)));
  return remember(next(choices,correct?'praise':'retry',previous));
}

export function gentleRecast(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").replace(/[.。]+$/, "").slice(0, 100);
}
