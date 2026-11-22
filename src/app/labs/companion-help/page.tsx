"use client";
import Image from 'next/image';
import {useRef,useState,useSyncExternalStore} from 'react';
import {helpPlace,leveledHelpQuest} from '@/modules/Cultivation/companionHelp';
import {cultivationHealthCredit} from '@/modules/Cultivation/cultivationHealthCredit';
import {SavedSpeakingHealthProgress} from '@/modules/UI/SpeakingHealthProgress';
import {speakingLevelFromLink,supportedSpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {helpFriend} from '@/modules/Cultivation/companionHelpVoice';
import {useMissionRealtime} from '@/modules/Speaking/useMissionRealtime';
import {coinMissionKey} from '@/modules/Speaking/coinMissionKey';
import {loadSave,persistSave,recordCultivationTurn,type SaveSlot} from '@/modules/Save/storage';
import {backpackFor} from '@/modules/Adventure/cloudhavenBackpack';
import {islandURL,isIslandOrigin} from '@/modules/Network/siteRuntime.mjs';
import styles from '../cave-rescue/rescue.module.css';
import {VoiceControls} from '../cave-rescue/VoiceControls';
import {SpeakingWordStudy} from '@/modules/Speaking/SpeakingWordStudy';
import {SpeakingHelp} from '@/modules/Speaking/SpeakingHelp';
import {retryMessage} from '@/modules/Speaking/retrySupport';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {useBeginnerSupport} from '@/modules/Speaking/useBeginnerSupport';
import {guidedLesson} from '@/modules/Cultivation/guidedAdventure';
import {GuidedSpeaking} from '@/modules/Cultivation/GuidedSpeaking';
import {CubHomeDemonstration} from '@/modules/Cultivation/CubHomeDemonstration';
import {LessonDemonstration} from '@/modules/Cultivation/LessonDemonstration';
import {lessonDemonstration} from '@/modules/Cultivation/lessonDemonstrations';
import {ChineseMissionHelp} from '@/modules/Cultivation/ChineseMissionHelp';
import {MissionPictureClue} from '@/modules/Cultivation/MissionPictureClue';
import {MissionStoryArtwork} from '@/modules/Cultivation/MissionStoryArtwork';
import {missionStoryArt,missionStoryAfterArt} from '@/modules/Cultivation/missionStoryArt';
const subscribe=()=>()=>{};
function answerWindow(){if(window.opener)return window.opener;if(new URLSearchParams(location.search).get('embedded')==='1'&&window.parent!==window)return window.parent;return null;}
export default function Help(){const ready=useSyncExternalStore(subscribe,()=>true,()=>false);return ready?<HelpClient/>:<main>Finding your friend…</main>;}
function HelpClient(){
 const beginner=useBeginnerSupport();
 const [link]=useState(()=>{const q=new URLSearchParams(location.search),slot=q.get('slot'),place=helpPlace(q.get('place')||''),origin=q.get('islandOrigin');if(!place||!['1','2','3','test'].includes(slot||'')||!origin||!isIslandOrigin(origin))return null;const preview=q.get('preview')==='1';try{const bp=preview?null:backpackFor(slot!),level=speakingLevelFromLink(q,bp?.speakingLevel,preview),friend=helpFriend(place.id,q.get('friend')||'',bp?.spirits,preview);if(!friend)return null;return{place,level,slot:slot==='test'?'test':Number(slot) as SaveSlot,origin,nonce:q.get('nonce')||'',preview,friend,volume:preview?.8:loadSave(slot==='test'?'test':Number(slot) as SaveSlot).settings.microphoneVolume};}catch{return null;}});
 const [done,setDone]=useState(false),[error,setError]=useState(''),[previewHelp,setPreviewHelp]=useState(false),[previewIndex,setPreviewIndex]=useState(0);const recordingFailed=useRef(false),guidedAssisted=useRef(false);
 const tutorial=new URLSearchParams(location.search).get('tutorial')==='1'&&link?.place.id==='cub';
 const quest=leveledHelpQuest(link?.place.id||'water',tutorial?1:link?.level||1);
 function finish(){if(!link||recordingFailed.current)return;setDone(true);if(link.preview)return;answerWindow()?.postMessage({type:'cloudhaven-help-spoken',slot:String(link.slot),place:link.place.id,friend:link.friend.name,nonce:link.nonce,...(guidedLesson(link.place.id)?{assisted:guidedAssisted.current}:{})},link.origin);}
const voice=useMissionRealtime(link?{id:quest.id+'--'+link.friend.id,voiceIntro:quest.opening,recordingManifest:'/assets/cultivation/speech-mini-v1/manifest.json',coinKey:link&&!link.preview?coinMissionKey(guidedLesson(link.place.id)?'guided':'island',link.place.id,tutorial?1:link.level):undefined}:null,quest.turns,1,link?.volume||.8,'',(turnId,assessment)=>{if(!link||link.preview)return;try{persistSave(recordCultivationTurn(loadSave(link.slot),quest.id,{...assessment,...cultivationHealthCredit(turnId,link.level,tutorial||!!guidedLesson(link.place.id)),source:'Immortal Cultivation World'},quest.targetWords),link.slot);recordingFailed.current=false;if(!assessment.correct&&guidedLesson(link.place.id))guidedAssisted.current=true;if(guidedLesson(link.place.id))window.opener?.postMessage({type:'cloudhaven-guided-attempt',slot:String(link.slot),place:link.place.id,friend:link.friend.name,nonce:link.nonce,attemptId:crypto.randomUUID()},link.origin);}catch{recordingFailed.current=true;setError('Saving failed. Please try again.');}},finish,false);
 const questionIndex=link?.preview?previewIndex:voice.turnIndex;
 const currentTurn=link?.preview?quest.turns[previewIndex]:voice.currentTurn||quest.turns[0];
 function back(){voice.reset();if(link&&new URLSearchParams(location.search).get('embedded')==='1'&&window.parent!==window){answerWindow()?.postMessage({type:'cloudhaven-help-close',slot:String(link.slot),nonce:link.nonce},link.origin);return;}if(window.opener&&!window.opener.closed){window.opener.focus();window.close();}else location.href=islandURL('');}
 if(!link)return<main className={styles.page} data-beginner={beginner}><section className={styles.card}><h1>Open this task from your island.</h1></section></main>;
 const guided=guidedLesson(link.place.id);
 if(guided)return <GuidedSpeaking key={guided.id} slot={String(link.slot)} lesson={guided} voice={voice} done={done} preview={link.preview} volume={link.volume} back={back} onModel={()=>{guidedAssisted.current=true;}} error={error}/>;
 const supportHint=link.place.id==='cub'&&(tutorial||link.level<=2)?'Come home with us.':currentTurn.hints[beginner||link.level===4?1:voice.adaptiveLevel];
 const pictureFirst=beginner||supportedSpeakingLevel(tutorial?1:link.level);
 const storyArt=missionStoryArt({sceneId:link.place.id,turnId:currentTurn.id,character:link.friend})||missionStoryAfterArt({sceneId:link.place.id,turnId:currentTurn.id,character:link.friend});
 const illustrated=!!storyArt&&!done;
 const demoDefinition=illustrated?undefined:lessonDemonstration(currentTurn.id);
 const support=<SpeakingHelp key={currentTurn.id} options={quest.turns[questionIndex]?.beginnerChoices} sceneVisual={<MissionPictureClue turnId={currentTurn.id}/>} onSupport={voice.markSupport} onPause={voice.cancelAttempt} visualPlacement={illustrated?'external':'inline'} supported={pictureFirst} turnId={currentTurn.id} prompt={currentTurn.prompt} hint={supportHint} context={quest.opening} image={link.friend.image} name={link.friend.name} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voiceState={link.preview?undefined:voice.state} retry={link.preview?(previewHelp?{turnId:currentTurn.id,message:retryMessage({prompt:currentTurn.prompt,feedback:'Try again.',heardText:'A cake.'})}:null):voice.retryHelp} demonstration={demoDefinition?(run,paused)=><LessonDemonstration key={currentTurn.id} definition={demoDefinition} run={run} paused={paused}/>:!illustrated&&link.place.id==='cub'?(run,paused)=><CubHomeDemonstration run={run} paused={paused}/>:undefined}/>;
 return <main className={styles.page} data-beginner={pictureFirst} data-story-illustrated={illustrated} data-visual-story={!illustrated&&(!!demoDefinition||link.place.id==='cub')}><section className={styles.card}>
  <header><span>{link.place.name.toUpperCase()} · HELP A FRIEND</span><button onClick={back}>Not now</button></header>
  <div className={styles.content}>
   <div className={`${styles.portrait} ${illustrated?styles.storyPortrait:''}`}>{illustrated?<MissionStoryArtwork sceneId={link.place.id} turnId={currentTurn.id} character={link.friend} priority/>:<Image src={link.friend.image} alt={link.friend.name} width={500} height={500}/>}<h1>{link.friend.name}</h1>{!illustrated&&<p className={styles.friendCaption}>A little help. A new adventure.</p>}</div>
   <div className={styles.dialogue}>
    <SavedSpeakingHealthProgress slot={link.slot} level={tutorial||guided?1:link.level} preview={link.preview}/>
    {done?<><h2>{quest.turns.length===1?'Your friend heard your idea!':'Let us go together!'}</h2><p>{link.place.action}</p><button onClick={back}>Back to island</button></>:<>
     <SpeakingWordStudy turnId={currentTurn.id} slot={link.slot} preview={link.preview}><div className={styles.questionCard}>
      <div className={styles.questionProgress}><span>Question {Math.min(questionIndex+1,quest.turns.length)} of {quest.turns.length}</span><ol aria-label="Conversation progress">{quest.turns.map((turn,i)=><li key={turn.id} data-current={i===questionIndex} data-done={i<questionIndex} aria-current={i===questionIndex?'step':undefined}><span className={styles.srOnly}>Question {i+1}{i<questionIndex?' finished':''}</span></li>)}</ol></div>
      <h2>{currentTurn.prompt}</h2>
      <QuestionReplay text={currentTurn.prompt} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voice={link.preview?undefined:voice} volume={link.volume}/>
     </div>
     <ChineseMissionHelp key={'zh-'+currentTurn.id} slot={String(link.slot)} preview={link.preview} prompt={currentTurn.prompt} opening={quest.opening} voiceState={link.preview?undefined:voice.state} onPause={voice.cancelAttempt} onSupport={voice.markSupport} volume={link.volume}/>
     {pictureFirst&&support}
     {link.preview?<div className={styles.previewControls}><p>Preview only. No microphone or saved progress.</p><div><button disabled={previewIndex===0} onClick={()=>setPreviewIndex(i=>i-1)}>Previous question</button><button disabled={previewIndex===quest.turns.length-1} onClick={()=>{setPreviewIndex(i=>i+1);setPreviewHelp(false);}}>Next question</button><button onClick={()=>setPreviewHelp(value=>!value)}>Show help example</button></div></div>:<VoiceControls voice={voice} friend={link.friend.name}/>}
     {error&&<p className={styles.feedback} role="status">{error}</p>}
     {!pictureFirst&&support}</SpeakingWordStudy>
    </>}
    <details className={styles.story}><summary>What happened?</summary><p>{quest.opening}</p></details>
    <small>{quest.turns.length===1?'One short answer. Then help your friend.':`${quest.turns.length} short answers. Then a little adventure.`}</small><details><summary>For parents · Level {tutorial?1:link.level}</summary><p>{tutorial?'Supported first rescue. Your saved level is unchanged.':'Game difficulty, not a school grade.'}</p></details>
   </div>
  </div>
 </section></main>;
}
