"use client";
import Image from 'next/image';
import {useRef,useState,useSyncExternalStore} from 'react';
import {CAVE_ID,CAVES,caveDefinition,leveledCaveQuest} from '@/modules/Cultivation/caveContent';
import {cultivationHealthCredit} from '@/modules/Cultivation/cultivationHealthCredit';
import {SavedSpeakingHealthProgress} from '@/modules/UI/SpeakingHealthProgress';
import {speakingLevelFromLink,speakingGrade,supportedSpeakingLevel,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {completeCaveRescue} from '@/modules/Adventure/caveRescueSave';
import {useMissionRealtime} from '@/modules/Speaking/useMissionRealtime';
import {coinMissionKey} from '@/modules/Speaking/coinMissionKey';
import {loadSave,persistSave,recordCultivationTurn,type SaveSlot} from '@/modules/Save/storage';
import {backpackFor} from '@/modules/Adventure/cloudhavenBackpack';
import {gameUrls,islandURL,isIslandOrigin} from '@/modules/Network/siteRuntime.mjs';
import {orderChoices} from '@/modules/UI/orderChoices';
import {SpeakableText} from '@/modules/UI/SpeakableText';
import styles from './rescue.module.css';
import {VoiceControls} from './VoiceControls';
import {SpeakingWordStudy} from '@/modules/Speaking/SpeakingWordStudy';
import {SpeakingHelp} from '@/modules/Speaking/SpeakingHelp';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {useBeginnerSupport} from '@/modules/Speaking/useBeginnerSupport';
import {beginnerChoicePicture} from '@/modules/Speaking/beginnerPictures';
import {ChineseMissionHelp} from '@/modules/Cultivation/ChineseMissionHelp';
import {MissionPictureClue} from '@/modules/Cultivation/MissionPictureClue';
import {MissionStoryArtwork} from '@/modules/Cultivation/MissionStoryArtwork';
import {missionStoryArt,missionStoryAfterArt} from '@/modules/Cultivation/missionStoryArt';
type LinkState={slot:SaveSlot;grade:1|2|3;level:SpeakingLevel;nonce:string;origin:string;preview:boolean;cave:string};
function readSlot(slot:SaveSlot){const raw=JSON.parse(localStorage.getItem(`pokemon-adventure-save-v2-slot-${slot}`)||'null');if(!raw?.missions?.inventory||!Number.isFinite(raw.missions.inventory['Poké Coin']||0))throw Error('Slot unavailable');return loadSave(slot);}
function ChoicePicture({label}:{label:string}){const picture=beginnerChoicePicture(label);return picture.startsWith('/')?<Image src={picture} alt="" width={76} height={64} style={{objectFit:'contain'}}/>:<>{picture}</>;}
const subscribe=()=>()=>{};
export default function CaveRescue(){const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);return hydrated?<CaveRescueClient/>:<main className={styles.page}>Finding your spirit friend…</main>;}
function CaveRescueClient(){
 const beginner=useBeginnerSupport();
 const[initial]=useState(()=>{const q=new URLSearchParams(location.search),slot=q.get('slot'),origin=q.get('islandOrigin')||gameUrls().islandOrigin;let link:LinkState|null=null,volume=.8,error='';if(['1','2','3','test'].includes(slot||'')&&isIslandOrigin(origin)){try{const preview=q.get('preview')==='1',level=speakingLevelFromLink(q,preview?undefined:backpackFor(slot!).speakingLevel,preview);const next:LinkState={slot:slot==='test'?'test':Number(slot) as SaveSlot,level,grade:speakingGrade(level),nonce:q.get('nonce')||'',cave:CAVES.some(c=>c.id===q.get('cave'))?q.get('cave')!:CAVE_ID,origin,preview};if(!next.preview)volume=readSlot(next.slot).settings.microphoneVolume;link=next;}catch{error='Connect your My Room slot first. Your save is unchanged.';}}return{link,volume,error};});
 const{link,volume:micVolume}=initial;const[solved,setSolved]=useState(false),[complete,setComplete]=useState(false),[feedback,setFeedback]=useState(initial.error),[previewTurn,setPreviewTurn]=useState(0),[saveFailed,setSaveFailed]=useState(false);const committed=useRef(false);
 const cave=caveDefinition(link?.cave||CAVE_ID),CAVE_SPIRIT=cave.spirit;
 const quest=leveledCaveQuest(link?.level||1,cave.id);
 const finishRescue=()=>{
  if(!link||link.preview||committed.current)return;
  try{persistSave(completeCaveRescue(readSlot(link.slot),link.grade,link.cave).save,link.slot);committed.current=true;setSaveFailed(false);setComplete(true);sendCompletion(link);}catch{setSaveFailed(true);setFeedback('Your rescue is ready. Saving failed. Try again.');}
 };
 const liveVoice=useMissionRealtime(link?{id:quest.id,voiceIntro:quest.speakingOpening,recordingManifest:'/assets/cultivation/speech-mini-v1/manifest.json',coinKey:link&&!link.preview?coinMissionKey('cave',cave.id,link.level):undefined}:null,quest.turns,1,micVolume,'',(turnId,assessment)=>{if(!link||link.preview)return;try{persistSave(recordCultivationTurn(readSlot(link.slot),quest.id,{...assessment,...cultivationHealthCredit(turnId,link.level),source:'Immortal Cultivation World'},quest.targetWords),link.slot);}catch{setFeedback('Saving failed. Your original slot is unchanged.');}},finishRescue,false);
 const voice=link?.preview?{...liveVoice,turnIndex:previewTurn}:liveVoice;
 function sendCompletion(l:LinkState){if(!window.opener||window.opener.closed)return;try{window.opener.postMessage({type:'cloudhaven-cave-rescued',cave:l.cave,slot:String(l.slot),nonce:l.nonce,payload:backpackFor(String(l.slot))},l.origin);}catch{setFeedback('Saved! Return to your island and refresh your backpack.');}}
 const returnToCave=()=>{voice.reset();if(link&&complete)sendCompletion(link);if(window.opener&&!window.opener.closed){window.opener.focus();window.close();}else location.href=link?.preview?islandURL('?tour=forest&cave='+encodeURIComponent(cave.id)):'/labs/cloudhaven-link?slot='+String(link?.slot||1);};
 if(!link)return<main className={styles.page}><section className={styles.card}><h1>Open this rescue from a cave.</h1><p role="status" data-reviewed-answer={solved?true:undefined}>{feedback}</p><a href={islandURL('')}>Back to Cloudhaven</a></section></main>;
 const prompt=link.preview?quest.turns[previewTurn]:(voice.currentTurn||quest.turns[0]);
 const pictureFirst=beginner||supportedSpeakingLevel(link.level);
 const storyTurn=solved?prompt.id:undefined;
 const storyArt=complete?null:missionStoryArt({sceneId:cave.id,turnId:storyTurn,level:link.level})||missionStoryAfterArt({sceneId:cave.id,turnId:storyTurn});
 const illustrated=!!storyArt;
 const support=<><ChineseMissionHelp key={'zh-'+prompt.id} slot={String(link.slot)} preview={link.preview} prompt={prompt.prompt} opening={quest.speakingOpening} voiceState={link.preview?undefined:liveVoice.state} onPause={liveVoice.cancelAttempt} onSupport={liveVoice.markSupport} volume={micVolume}/><SpeakingHelp options={quest.turns[voice.turnIndex]?.beginnerChoices} sceneVisual={<MissionPictureClue turnId={prompt.id}/>} onSupport={liveVoice.markSupport} onPause={liveVoice.cancelAttempt} visualPlacement={illustrated?'external':'inline'} supported={supportedSpeakingLevel(link.level)} turnId={prompt.id} prompt={prompt.prompt} hint={prompt.hints[beginner||link.level===4?1:voice.adaptiveLevel]} context={quest.speakingOpening} image={CAVE_SPIRIT.image} name={CAVE_SPIRIT.name} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voiceState={link.preview?undefined:liveVoice.state} retry={link.preview?null:liveVoice.retryHelp}/></>;
 return<main className={styles.page} data-beginner={beginner} data-story-illustrated={illustrated}><section className={styles.card}><header><span>{cave.name.toUpperCase()} · SLOT {String(link.slot).toUpperCase()}</span><button onClick={returnToCave}>Back to cave</button></header><div className={styles.content}><div className={`${styles.portrait} ${illustrated?styles.storyPortrait:''}`}>{illustrated?<MissionStoryArtwork sceneId={cave.id} turnId={storyTurn} level={link.level} priority/>:<Image src={complete?CAVE_SPIRIT.image:CAVE_SPIRIT.trappedImage} alt={complete?CAVE_SPIRIT.name+' is free':CAVE_SPIRIT.name+' needs your help'} width={500} height={500} priority/>}<h1>{CAVE_SPIRIT.name}</h1></div><div className={styles.dialogue}>
 <SavedSpeakingHealthProgress slot={link.slot} level={link.level} preview={link.preview}/>
 {!solved&&!complete&&!illustrated&&<MissionPictureClue sceneId={cave.id} level={link.level}/>}
 {complete?<><small>FRIEND RESCUED</small><h2>We can go home together!</h2><p>Your coins and new friend are saved to Slot {String(link.slot)}.</p><button onClick={returnToCave}>Return with {CAVE_SPIRIT.name}</button></>:!solved?<><p><SpeakableText text={quest.opening}/></p><h2>{quest.choicePrompt}</h2><QuestionReplay text={quest.opening+' '+quest.choicePrompt} manifest="/assets/cultivation/speech-mini-v1/manifest.json" volume={micVolume}/><ChineseMissionHelp key={'zh-choice-'+quest.id} slot={String(link.slot)} preview={link.preview} prompt={quest.choicePrompt} opening={quest.opening} volume={micVolume}/><div className={styles.choices}>{orderChoices(quest.id,quest.choices).map(choice=><button key={choice.label} onClick={()=>{setFeedback(choice.response);if(choice.correct)setSolved(true);}}>{(beginner||link.level<=2)&&<span className={styles.beginnerChoice} aria-hidden="true"><ChoicePicture label={choice.label}/></span>}{choice.label}</button>)}</div></>:<SpeakingWordStudy turnId={prompt.id} slot={link.slot} preview={link.preview}><small>HELP {CAVE_SPIRIT.name.toUpperCase()} · {Math.min(voice.turnIndex+1,quest.turns.length)} / {quest.turns.length}</small><h2>{prompt.prompt}</h2><QuestionReplay text={prompt.prompt} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voice={link.preview?undefined:liveVoice} volume={micVolume}/>{pictureFirst&&support}{link.preview?<p>Preview only. No microphone, coins, or saved progress.</p>:<VoiceControls voice={liveVoice} friend={CAVE_SPIRIT.name}/>}{!pictureFirst&&support}</SpeakingWordStudy>}
 {link.preview&&solved&&<button disabled={previewTurn>=quest.turns.length-1} onClick={()=>{setPreviewTurn(previewTurn+1);}}>Next example</button>}{saveFailed&&<button onClick={finishRescue}>Save rescue again</button>}<p role="status" data-reviewed-answer={solved?true:undefined}>{feedback}</p><small>Level {link.level} · Short answers are welcome.</small></div></div></section></main>;
}
