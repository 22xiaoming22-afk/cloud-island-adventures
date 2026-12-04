'use client';
import {useEffect,useMemo,useState} from 'react';
import {CULTIVATION_QUESTS,type CultivationQuest} from '@/modules/Cultivation/cultivationContent';
import {palaceQuestsForLevel} from '@/modules/Cultivation/leveledContent';
import {MissionStoryArtwork} from '@/modules/Cultivation/MissionStoryArtwork';
import {CultivationBeastArt} from '@/modules/Cultivation/CultivationBeastArt';
import {SpeakingWordStudy} from '@/modules/Speaking/SpeakingWordStudy';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {SPEAKING_LEVELS,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {createSpiritEncounter} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {orderChoices} from '@/modules/UI/orderChoices';

// The online palace replays authored scenes and only records device-local vocabulary exposure.
export function OnlinePalace({completed,trailScope,phraseProgress,onBack}:{completed:Record<string,number>;trailScope?:string;phraseProgress?:unknown;onBack:()=>void}){
 const encounter=useMemo(()=>createSpiritEncounter({
  scope:()=>trailScope??'',storage:()=>localStorage,
  allowed:()=>!document.hidden&&document.documentElement.dataset.parentSessionPaused!=='true',
 }),[trailScope]);
 useEffect(()=>encounter.stop,[encounter]);
 const closeQuest=()=>{encounter.stop();setQuest(null);};
 const [level,setLevel]=useState<SpeakingLevel>(1);
 const [quest,setQuest]=useState<CultivationQuest|null>(null);
 const [step,setStep]=useState(0);
 const [feedback,setFeedback]=useState('');
 const turn=quest&&step>0?quest.turns[step-1]:undefined;
 const manifest='/assets/cultivation/speech-mini-v1/manifest.json';
 return <main className="game-shell cultivation-screen">
  <header className="cultivation-bar"><strong>Sky Palace · Speaking Adventure</strong><button onClick={onBack}>Main menu</button></header>
  {!quest?<section className="cultivation-trail"><header><h1>Meet a spirit</h1><p>Choose a friend and listen to their story. The microphone is off. Listening does not earn rescue rewards.</p></header>
   <label>Story level <select value={level} onChange={event=>setLevel(Number(event.target.value) as SpeakingLevel)}>{SPEAKING_LEVELS.map(item=><option key={item.level} value={item.level}>Level {item.level===2.5?'2A':item.level}</option>)}</select></label>
   <div className="cultivation-quest-grid">{palaceQuestsForLevel(CULTIVATION_QUESTS,level).map(item=><article key={item.id} className="cultivation-quest-node">
    <CultivationBeastArt image={item.beastImage} name={item.beastName}/><div><small>{completed[item.id]?'Already rescued':item.beastName}</small><h2>{item.title}</h2><p>{item.location}</p><button className="cultivation-primary" onClick={()=>{setStep(0);setFeedback('');setQuest(item);encounter.meet(item.beastName,{replay:true});}}>Visit {item.beastName}</button></div>
   </article>)}</div></section>:<section className="cultivation-stage"><button className="cultivation-back" onClick={closeQuest}>Back to spirits</button>
   <article className="cultivation-story-card"><div className="cultivation-story-art"><MissionStoryArtwork sceneId={quest.id} turnId={turn?.id}/></div><div className="cultivation-story-copy">
    <small>{quest.beastName} · {step+1} / {quest.turns.length+1}</small>
    <SpeakingWordStudy turnId={turn?.id??''} slot={1} trailScope={trailScope} phraseProgress={phraseProgress}>{!turn&&<p>{quest.opening}</p>}<h2>{turn?.prompt??quest.choicePrompt}</h2>
    <QuestionReplay key={step} manifest={manifest} text={turn?.prompt??(quest.opening+' '+quest.choicePrompt)}/>
    {!turn?<><div className="cultivation-choice-grid">{orderChoices(quest.id,quest.choices).map(choice=><button key={choice.label} onClick={()=>{setFeedback(choice.response);if(choice.correct)setStep(1);}}>{choice.label}</button>)}</div><p role="status">{feedback}</p></>:<>
     <p data-reviewed-answer={step===1?true:undefined}>{step===1&&feedback}</p><small>Listen and think. Microphone off.</small>
     <button className="cultivation-primary" onClick={()=>step===quest.turns.length?closeQuest():setStep(step+1)}>{step===quest.turns.length?'Back to spirits':'Next part'}</button>
    </>}
    </SpeakingWordStudy>
   </div></article></section>}
 </main>;
}
