'use client';
import Image from 'next/image';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import lineAudio from './phraseLineAudio.json';
import levels from './trailLevels.json';
import glossary from './trailGloss.json';
import extraGloss from './trailExtraGloss.json';
import extras from './trailExtraAudio.json';
import recordings from './trailWordAudio.json';
import wordArt from './wordArt.json';
import {PhraseAdventure as Classic} from './PhraseAdventure';
import {normalizePhraseProgress,recordPhraseAnswer,type PhraseProgress} from './content.mjs';
import styles from './TrailAdventure.module.css';

type Props={chinese?:boolean;onChineseChange?:(value:boolean)=>void;progress?:unknown;onProgress?:(p:PhraseProgress)=>void;onAnswer?:(q:string,a:string)=>Promise<boolean>;onBack:()=>void};
type WordCue={url:string;start:number;end:number};
const cues:Record<string,WordCue>={...extras,...recordings}, gloss:Record<string,string[]>={...extraGloss,...glossary};
const pattern=/([A-Za-z]+(?:['’][A-Za-z]+)*)/g, english=/^[A-Za-z]/;
// Use the illustration only for words it literally depicts, not every word sharing an old symbol.
const paintedKinds:Record<string,string>=wordArt.kinds, literalWordKinds:Record<string,string>=wordArt.words;
const relations:Record<string,string>={because:'原因 → 結果',first:'① → ② → ③',next:'① → ②',then:'① → ②',after:'先 → 後',before:'前 → 後',together:'你 ＋ 夥伴',alone:'只有一位',into:'外面 → 裡面',in:'在裡面',from:'起點 →',toward:'→ 目的地',than:'比較兩者',less:'多 → 少',heavier:'輕 ＜ 重',lighter:'重 → 輕',likely:'線索 → 推測',when:'在那個時候',and:'A ＋ B',for:'我 → 你',on:'在上面',now:'就是現在',balanced:'兩邊一樣重'};
const englishRelations:Record<string,string>={because:'cause → effect',first:'① → ② → ③',next:'① → ②',then:'① → ②',after:'A → B',before:'A → B',together:'you + me',alone:'just one',into:'out → in',in:'inside',from:'start →',toward:'→ goal',than:'A vs. B',less:'more → less',heavier:'light < heavy',lighter:'heavy → light',likely:'clue → guess',when:'at that time',and:'A + B',for:'me → you',on:'on top',now:'right now',balanced:'A = B'};
function WordReader({text,focus,onHear}:{text:string;focus:string;onHear:(word:string)=>void}){return <>{text.split(pattern).map((part,i)=>english.test(part)?<button key={i} className={styles.word} data-focus={part.toLowerCase()===focus.toLowerCase()} aria-label={'Hear '+part} onClick={()=>onHear(part)}>{part}</button>:<span key={i}>{part}</span>)}</>;}
const preferenceKey='skysprig.phrase.chinese';
function subscribeLanguage(notify:()=>void){window.addEventListener('phrase-language',notify);return ()=>window.removeEventListener('phrase-language',notify);}
function readLanguage(){try{return sessionStorage.getItem(preferenceKey)!=='off';}catch{return true;}}
export function TrailAdventure(props:Props){
 const savedChinese=useSyncExternalStore(subscribeLanguage,readLanguage,()=>false);
 const [visitChinese,setVisitChinese]=useState<boolean|null>(null);
 const zh=props.chinese??visitChinese??savedChinese;
 function toggle(){if(props.onChineseChange)props.onChineseChange(!zh);else{try{sessionStorage.setItem(preferenceKey,zh?'off':'on');setVisitChinese(null);window.dispatchEvent(new Event('phrase-language'));}catch{setVisitChinese(!zh);}}}
 const languageButton=<button type="button" role="switch" aria-checked={zh} onClick={toggle}>{zh?'顯示中文 · On':'Show Chinese · Off'}</button>;
 const progress=normalizePhraseProgress(props.progress);
 const [page,setPage]=useState<'map'|'quest'|'end'|'classic'>('map'),[level,setLevel]=useState(0),[step,setStep]=useState(0);
 const [picked,setPicked]=useState(''),[solved,setSolved]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[word,setWord]=useState('');
 const [audioNote,setAudioNote]=useState('');const lock=useRef(false),playId=useRef(0),ctx=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),whole=useRef<HTMLAudioElement|null>(null),cache=useRef(new Map<string,AudioBuffer>());
 const chapter=levels[level],q=chapter.questions[step],finished=(i:number)=>levels[i].questions.filter(v=>progress.questions[v.id]?.correct).length;
 function stop(){playId.current++;if(source.current){try{source.current.stop();}catch{}source.current=null;}whole.current?.pause();whole.current=null;if(typeof window!=='undefined'&&'speechSynthesis' in window)window.speechSynthesis.cancel();}
 useEffect(()=>()=>{stop();if(ctx.current)void ctx.current.close().catch(()=>{});ctx.current=null;},[]);
 function reset(){stop();setWord('');setAudioNote('');setPicked('');setSolved(false);setNotice('');}
 function start(i:number,replay=false){reset();setLevel(i);const first=levels[i].questions.findIndex(v=>!progress.questions[v.id]?.correct);setStep(replay||first<0?0:first);setPage('quest');}
 function playSentence(text:string,url?:string){stop();const id=playId.current;setAudioNote('');const clip=url||(lineAudio as Record<string,string>)[text];if(!clip){setAudioNote('Audio unavailable. Please try again.');return;}const a=new Audio(clip);whole.current=a;void a.play().catch(()=>{if(playId.current===id)setAudioNote('Sound could not play. Please tap again.');});}
 async function hear(raw:string){
  stop();const id=playId.current,key=raw.toLowerCase().replaceAll('’',"'");setWord(key);setAudioNote('');
  const entry=cues[key];
  if(entry){try{const ac=ctx.current??(ctx.current=new AudioContext());await ac.resume();let buffer=cache.current.get(entry.url);
    if(!buffer){const res=await fetch(entry.url);if(!res.ok)throw Error();buffer=await ac.decodeAudioData(await res.arrayBuffer());if(cache.current.size>=12)cache.current.delete(cache.current.keys().next().value!);cache.current.set(entry.url,buffer);}
    if(id!==playId.current)return;const s=ac.createBufferSource();s.buffer=buffer;s.connect(ac.destination);source.current=s;s.start(0,entry.start,entry.end-entry.start);return;
   }catch{if(id!==playId.current)return;}}
  if(!('speechSynthesis' in window)){setAudioNote('Word audio is unavailable.');return;}
  const u=new SpeechSynthesisUtterance(raw);u.lang='en-US';u.rate=.82;u.onerror=()=>{if(id===playId.current)setAudioNote('This device has no English voice.');};window.speechSynthesis.speak(u);
 }
 function listen(text:string,url?:string){return <button type="button" className={styles.linePlay} title={zh?'播放這段英文':'Play audio'} aria-label={'Listen: '+text} onClick={()=>playSentence(text,url)}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button>;}
 function lines(text:string){return <span className={styles.lineRow}>{reader(text)} {listen(text)}</span>;}
 function reader(text:string){return <WordReader text={text} focus={q.word} onHear={hear}/>;}
 async function choose(answer:string){if(lock.current||solved)return;lock.current=true;setBusy(true);stop();try{let ok=false;if(props.onAnswer)ok=await props.onAnswer(q.id,answer);else if(props.onProgress){props.onProgress(recordPhraseAnswer(progress,q.id,answer));ok=answer===q.answer;}else throw Error();setPicked(answer);setSolved(ok);setNotice(ok?'That fits the story.':q.clue);}catch{setNotice('Not saved yet. Check your connection and try again.');}finally{lock.current=false;setBusy(false);}}
 function next(){if(!solved)return;reset();if(step<4)setStep(step+1);else setPage('end');}
 if(page==='classic')return <div className={styles.classicWrap}>{languageButton}<Classic {...props} chinese={zh} listen={listen} onStop={stop} onBack={()=>{reset();setPage('map');}}/>{audioNote&&<p role="status">{audioNote}</p>}</div>;
 const currentWord=word||q.word.toLowerCase(),[meaning,icon]=gloss[currentWord]??[];
 const painting=paintedKinds[literalWordKinds[currentWord]||icon||''];
 return <main className={styles.shell} lang="en">
 <header className={styles.top}><div><small>SKYSPRIG　 /　 STORY ATLAS</small><h1>Lantern Trail {zh&&<span lang="zh-Hant">燈籠小徑</span>}</h1></div>{languageButton}<button disabled={busy} onClick={()=>{reset();if(page==='map')props.onBack();else setPage('map');}}>{page==='map'?'Back to adventure':'Story map'}</button></header>
 {page==='map'?<><p className={styles.lead} lang={zh?'zh-Hant':'en'}>{zh?'提起燈籠，跟著靈獸走過十段旅程。每關五題，從一句邀請，到用線索解開河岸的謎。':'Take your lantern and follow your friends through ten chapters. Each chapter has five story questions.'}</p><div className={styles.grid}>{levels.map((l,i)=><button className={styles.tile} key={l.level} onClick={()=>start(i)}><Image src={l.image} alt={l.alt} width={600} height={320} sizes="(max-width:650px) 95vw, 32vw"/><span className={styles.tileBody}><small>LEVEL {String(l.level).padStart(2,'0')}{zh?'　·　'+l.skill:''}</small><strong>{l.title}</strong>{zh&&<span lang="zh-Hant">{l.zh}</span>}<span className={styles.meter} aria-label={finished(i)+' of 5'}>{l.questions.map(z=><i key={z.id} data-done={!!progress.questions[z.id]?.correct}/>)}</span><b>{finished(i)} / 5</b></span></button>)}</div><button className={styles.classic} onClick={()=>setPage('classic')}>Glowtail’s original story · {zh?'原有 30 題':'30 questions'}</button></>:
 page==='end'?<section className={styles.end}><Image src={chapter.after||chapter.image} alt={chapter.afterAlt||chapter.alt} width={720} height={400}/><small>LEVEL {chapter.level}　·　5 / 5</small><h2>{zh?chapter.zh:chapter.title} · Chapter complete</h2><p>{chapter.questions[4].sentence} {listen(chapter.questions[4].sentence,chapter.questions[4].audio)}</p><button onClick={()=>start(level,true)}>Play again</button>{level<9?<button onClick={()=>start(level+1)}>Next chapter →</button>:<button onClick={()=>setPage('map')}>Return to the story map</button>}</section>:
 <><div className={styles.strip}><strong>Level {chapter.level} · {zh?chapter.zh:chapter.title}</strong><span>Story beat {step+1} / 5</span></div>
 <div className={styles.layout}><figure className={styles.scene}><Image src={step===4&&chapter.after?chapter.after:chapter.image} alt={step===4&&chapter.afterAlt?chapter.afterAlt:chapter.alt} width={900} height={700} sizes="(max-width:760px) 95vw, 44vw" priority/><figcaption><small>{chapter.title}</small><p>{lines(chapter.intro)}</p></figcaption></figure>
 <section className={styles.panel}><small>{zh?'LISTEN　/　點字聽發音':'LISTEN　/　Tap a word'}</small><h2>{reader(q.sentence)}</h2>{listen(q.sentence,q.audio)}{zh&&<details key={q.id}><summary>中文提示</summary><p lang="zh-Hant">{q.meaning}</p></details>}
 <aside className={styles.card} aria-label="Word picture">{painting?<Image className={styles.wordPainting} src={painting} alt="" width={120} height={120} sizes="120px"/>:relations[currentWord]?<span className={styles.diagram}>{zh?relations[currentWord]:englishRelations[currentWord]}</span>:<Image src={chapter.image} alt="Story context" width={78} height={62} style={{objectFit:"cover",borderRadius:8}}/>}<div><small>WORD WINDOW</small><strong>{currentWord}</strong>{zh&&<span lang="zh-Hant">{meaning||'點選聽這個字，再回到句子裡找它的意思。'}</span>}</div></aside>
 <p className={styles.prompt}>{lines(q.prompt)}</p><div className={styles.answers}>{q.choices.map(c=><div className={styles.choiceRow} key={c.id}><button disabled={solved||busy} data-result={picked===c.id?(solved?'yes':'retry'):''} onClick={()=>void choose(c.id)}>{c.label}</button>{listen(c.label)}</div>)}</div>
 <details key={'read-'+q.id}><summary>Hear the words in the answers{zh?' · 選項逐字聽':''}</summary>{q.choices.map(c=><p key={c.id}>{reader(c.label)}</p>)}</details>
 <p role="status" aria-live="polite">{busy?'Checking…':notice?lines(notice):null}</p>{audioNote&&<p role="status" lang="en">{audioNote}</p>}{solved&&<button className={styles.next} onClick={next}>{step===4?'Finish chapter':'Continue the story'} →</button>}</section></div></>}
 </main>;
}
