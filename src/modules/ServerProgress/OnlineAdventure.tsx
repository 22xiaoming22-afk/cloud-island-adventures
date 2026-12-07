'use client';
import {useEffect,useMemo,useState} from 'react';
import dynamic from 'next/dynamic';
import {AdventureHome} from '@/modules/Adventure/AdventureHome';
import {bilingual,ChineseHintsSwitch,useChineseHints} from '@/modules/Adventure/ChineseHints';
import {useSpeakingAccess} from '@/modules/ParentAccess/useSpeakingAccess';
import {AdventureLoading} from '@/modules/UI/AdventureLoading';
import {useWorldAvailable} from './ProgressModeBoundary';
import {roomFriends} from '@/modules/Adventure/roomFriends';
import {useActivityArea} from '@/modules/Operations/ActivityPing';
import {StoryTrailAdventure as PhraseAdventure} from '@/modules/PhraseAdventure/StoryTrailAdventure';
import {LearnedWords} from '@/modules/Dashboard/LearnedWords';
import {notePlayWord} from '../../../outputs/sky-island-preview/rig/playVocabulary.mjs';
import {onlineTrailKey,trailExposure,noteTrailPreview} from '@/modules/PhraseAdventure/trailExposure';
import {allPhraseProgress} from '@/modules/PhraseAdventure/content.mjs';
import {projectProgress,type OnlineView} from './projection';
import {roomCommand} from './roomCommands';
import {useOnlineProgress} from './useOnlineProgress';
import styles from './OnlineAdventure.module.css';
const loading=()=> <AdventureLoading/>;
const HeroSetupForm=dynamic(()=>import('@/modules/Adventure/PlayerSetup').then(m=>m.HeroSetupForm),{loading});
const OnlinePalace=dynamic(()=>import('./OnlinePalace').then(m=>m.OnlinePalace),{loading:()=> <AdventureLoading step="palace"/>});
const SharedRoom=dynamic(()=>import('@/modules/Room/SharedRoom').then(m=>m.SharedRoom),{loading});

type Screen='home'|'room'|'phrases'|'settings'|'dashboard'|'cultivation'|'hero';
type Session=ReturnType<typeof useOnlineProgress>;
const explanation:Record<string,string>={
 conflict:'Another device changed your progress. Review the latest cloud version before trying again.',
 connection:'伺服器尚未確認這次請求。請檢查網路後重試。',
 rate_limited:'Please wait a moment, then check again. Your request is still safe.',
 migration_review:'A grown-up needs to review your original cloud backup before this slot can move online.',
 deleted_source:'The reviewed backup is not available. Your old files have not been changed.',
 journal_damaged:'The pending action needs help. Do not clear browser data; your cloud progress is still safe.',
};
/** Separate from the legacy save hooks: never calls loadSave, persistSave or a disk merge. */
export function OnlineAdventure({accountId,initialScreen='home'}:{accountId:string;initialScreen?:'home'|'room'|'phrases'|'cultivation'}){
 const session=useOnlineProgress(accountId,1);
 const speakingAllowed=useSpeakingAccess(initialScreen==='cultivation');
 return <OnlineGameView session={session} accountId={accountId} phonicsSaveKey={'online:'+accountId+':1'} initialScreen={initialScreen} speakingAllowed={speakingAllowed} checkingPalace={speakingAllowed===undefined}/>;
}

/** Also mounted by the isolated, disposable local integration harness. */
export function OnlineGameView({session,accountId,phonicsSaveKey,initialScreen='home',speakingAllowed=false,checkingPalace=false}:{session:Session;accountId?:string;phonicsSaveKey?:string;initialScreen?:'home'|'room'|'phrases'|'cultivation';speakingAllowed?:boolean;checkingPalace?:boolean}){
 const slot=1;
 const directIsland=useWorldAvailable();
 const [chinese,setChinese]=useChineseHints();
 const t=(en:string,zh:string)=>bilingual(chinese,en,zh);
 const [screen,setScreen]=useState<Screen>(initialScreen);
 const [initialized,setInitialized]=useState(false);
 const state=session.snapshot;
 const model=useMemo(()=>{if(!state?.initialized)return null;try{return projectProgress(state);}catch{return null;}},[state]);
 const confirmed=session.status==='ready',pending=session.status==='saving';
 const phraseProgress=model?.phraseAdventure;
 useEffect(()=>{if(!confirmed||!phonicsSaveKey||!phraseProgress)return;try{localStorage.setItem(onlineTrailKey(phonicsSaveKey),JSON.stringify(trailExposure(phonicsSaveKey,phraseProgress)));}catch{/* Browser-local review is optional. */}},[confirmed,phonicsSaveKey,phraseProgress]);
 const submit=async(command:Record<string,unknown>)=>session.submit(command);
 const checking=session.status==='loading'||(session.status==='session'&&['checking','suspended'].includes(session.code));
 if(!state&&checking)return <AdventureLoading step={session.status==='session'?'device':'progress'}/>;
 if(!state||!state.initialized)return <main className={styles.setup}>
  {confirmed&&state&&!state.initialized&&<h1>Start your adventure</h1>}
  {confirmed&&state&&!state.initialized?<><p>Continue from your backup, or start a new adventure if this is your first visit.</p><button disabled={initialized} onClick={()=>{setInitialized(true);void submit({type:'initialize',policy:'server-progress-v1'}).catch(()=>{}).finally(()=>setInitialized(false));}}>Open my adventure</button></>:<Status session={session}/>}
 </main>;
 if(!model)return <main className={styles.setup}><h1>無法顯示冒險進度</h1><p>收到的進度格式無法讀取，沒有建立空白存檔。</p><button onClick={session.retry}>重試</button></main>;
 const blocked=!confirmed&&!pending;
 return <>
  <span className="sr-only" role="status">{pending?'Saving your progress…':''}</span>
  {blocked&&!checking&&<div className={styles.blocker}><Status session={session}/></div>}
  <div key={session.readEpoch} inert={blocked||pending} hidden={blocked&&!checking} aria-busy={pending}>
   {!model.player||screen==='hero'?<main className={styles.setup}><h1>Create your hero</h1><p>Choose a nickname. It is saved with this cloud slot, never sent to a voice service.</p><HeroSetupForm slot={slot} initial={model.player} blocked={!confirmed} onSave={async profile=>{await submit({type:'profile',name:profile.name,gender:profile.gender});setScreen(initialScreen);}}/>{model.player&&<button onClick={()=>setScreen('home')}>Back to adventure</button>}</main>
   :screen==='cultivation'&&checkingPalace?<AdventureLoading step="access"/>
   :screen==='cultivation'&&!speakingAllowed&&initialScreen==='cultivation'?<main><p>This adventure is not available.</p><a href="/play">Main menu</a></main>
   :screen==='home'||(screen==='cultivation'&&!speakingAllowed)?<main className="game-shell adventure-home-screen"><AdventureHome chinese={chinese} onChineseChange={setChinese} directIsland={directIsland} playerName={model.player.name} returning={!!model.phraseAdventure && Object.keys(model.phraseAdventure.questions ?? {}).length>0} onGo={setScreen} onSpiritRoom={()=>setScreen('room')} speakingAllowed={speakingAllowed} accountId={accountId}/></main>
   :screen==='cultivation'?<OnlinePalace completed={model.completed} trailScope={phonicsSaveKey} phraseProgress={model.phraseAdventure} onBack={()=>{if(initialScreen==='cultivation')window.location.assign('/play');else setScreen('home');}}/>
   :screen==='room'?<OnlineRoom model={model} submit={submit} onBack={()=>setScreen('home')} trailVocabulary={phonicsSaveKey?Object.keys(trailExposure(phonicsSaveKey,model.phraseAdventure).words):[]} onVocabulary={(word,outcome)=>{if(!phonicsSaveKey)return;notePlayWord(phonicsSaveKey,word,outcome);if(outcome!=='miss')noteTrailPreview(phonicsSaveKey,[word]);}}/>
   :screen==='phrases'?<PhraseAdventure phonicsSaveKey={phonicsSaveKey} onStudyWords={words=>{if(phonicsSaveKey)noteTrailPreview(phonicsSaveKey,words);}} onWordAnswer={(word,ok)=>{if(phonicsSaveKey)notePlayWord(phonicsSaveKey,word,ok?"right":"miss");}} chinese={chinese} onChineseChange={setChinese} progress={model.phraseAdventure} onBack={()=>setScreen('home')} onAnswer={async(questionId,answerId)=>{const reply=await submit({type:'phrase_answer',questionId,answerId});if(typeof reply.result?.correct!=='boolean')throw Error('invalid_response');return reply.result.correct;}}/>
   :screen==='settings'?<main className={styles.setup}><h1>{t('Settings','設定')}</h1><p>{t('Your progress saves automatically to your account.','遊戲進度會自動存到你的帳號。')}</p><ChineseHintsSwitch enabled={chinese} onChange={setChinese}/><button onClick={()=>setScreen('hero')}>{t('Change your hero','修改角色')}</button><Preference label="Music" zhLabel="音樂" chinese={chinese} enabled={model.settings.music} change={()=>submit({type:'preferences',music:!model.settings.music,soundEffects:model.settings.soundEffects})}/><Preference label="Sound effects" zhLabel="音效" chinese={chinese} enabled={model.settings.soundEffects} change={()=>submit({type:'preferences',music:model.settings.music,soundEffects:!model.settings.soundEffects})}/><button onClick={()=>setScreen('home')}>{t('Back to adventure','回冒險首頁')}</button></main>
   :screen==='dashboard'?<main className={styles.setup} lang="zh-Hant"><h1>學習進度</h1>{phonicsSaveKey&&<LearnedWords scope={phonicsSaveKey} progress={model.phraseAdventure}/>}<p>此帳號已完成 {allPhraseProgress(model.phraseAdventure).correct} / {allPhraseProgress(model.phraseAdventure).total} 題情境片語練習。</p><p>這是遊戲練習紀錄，不是正式程度評量。沒有錄音、逐字稿或假造的口說成績。</p><button onClick={()=>setScreen('phrases')}>繼續情境練習</button><button onClick={()=>setScreen('home')}>回到冒險</button></main>
   :<main className={styles.setup}><h1>This area is being connected</h1><p>Its rewards are not server-verified yet. Your saved progress is unchanged.</p><button onClick={()=>setScreen('home')}>Back to adventure</button></main>}
  </div>
 </>;
}
function OnlineRoom({model,submit,onBack,trailVocabulary,onVocabulary}:{model:OnlineView;submit:(command:Record<string,unknown>)=>ReturnType<Session['submit']>;onBack:()=>void;trailVocabulary:readonly string[];onVocabulary:(word:string,outcome:"heard"|"right"|"miss")=>void}){
 useActivityArea('room');
 const companions=useMemo(()=>roomFriends(model.completed,model.caveFriends),[model.completed,model.caveFriends]);
 const buy=async(kind:string,itemId:string,placement?:number)=>{await submit({type:'purchase',kind,itemId,...(placement!==undefined?{placement}:{})});return true;};
 const room={...model.room,heroGender:model.player?.gender??'boy'};
 return <SharedRoom room={room} playerName={model.player?.name} companions={companions} coins={model.coins} onBack={onBack} trailVocabulary={trailVocabulary} onVocabulary={onVocabulary}
  onBuyAvatar={item=>buy('avatar',item.id)} onBuyAccessory={item=>buy('accessory',item.id)} onBuyBackground={item=>buy('background',item.id)} onBuyDecoration={(item,placement)=>buy('decoration',item.id,placement)}
  onChange={async next=>{const command=roomCommand(room,next);if(command)await submit(command);return true;}}/>;
}
function Preference({label,zhLabel,chinese,enabled,change}:{label:string;zhLabel:string;chinese:boolean;enabled:boolean;change:()=>Promise<unknown>}){return <button aria-pressed={enabled} onClick={()=>void change().catch(()=>{})}>{bilingual(chinese,label+': '+(enabled?'On':'Off'),zhLabel+'：'+(enabled?'開':'關'))}</button>;}
function Status({session}:{session:Session}){
 if(session.status==='loading')return <AdventureLoading/>;
 if(session.status==='saving')return <p role="status">Waiting for confirmation…</p>;
 if(session.status==='session'&&session.code==='replaced')return <><h1>Your adventure is open on another device</h1><p>This game has stopped. Sign in again to play here.</p><a href="/login">Sign in</a></>;
 if(session.status==='session')return <><h1>無法確認登入</h1><p>確認帳號前遊戲會暫停，原有進度保留。</p><button onClick={()=>location.reload()}>重試</button><a href="/account">Account</a></>;
 return <><h1>尚未確認雲端進度</h1><p role="alert">{explanation[session.code]||'無法確認雲端進度。請檢查網路後重試，不需要清除瀏覽器資料。'}</p><button onClick={session.retry}>重試</button><a href="/account">Ask a grown-up</a></>;
}
