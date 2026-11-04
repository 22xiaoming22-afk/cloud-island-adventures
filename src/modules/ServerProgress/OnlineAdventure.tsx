'use client';
import {useMemo,useState} from 'react';
import {AdventureHome} from '@/modules/Adventure/AdventureHome';
import {useSpeakingAccess} from '@/modules/ParentAccess/useSpeakingAccess';
import {AdventureLoading} from '@/modules/UI/AdventureLoading';
import {useWorldAvailable} from './ProgressModeBoundary';
import {OnlinePalace} from './OnlinePalace';
import {HeroSetupForm} from '@/modules/Adventure/PlayerSetup';
import {roomFriends} from '@/modules/Adventure/roomFriends';
import {SharedRoom} from '@/modules/Room/SharedRoom';
import {TrailAdventure as PhraseAdventure} from '@/modules/PhraseAdventure/TrailAdventure';
import {allPhraseProgress} from '@/modules/PhraseAdventure/content.mjs';
import {projectProgress,type OnlineView} from './projection';
import {roomCommand} from './roomCommands';
import {useOnlineProgress} from './useOnlineProgress';
import styles from './OnlineAdventure.module.css';

type Screen='home'|'room'|'phrases'|'settings'|'dashboard'|'cultivation'|'hero';
type Session=ReturnType<typeof useOnlineProgress>;
const explanation:Record<string,string>={
 conflict:'Another device changed your progress. Review the latest cloud version before trying again.',
 connection:'We could not confirm the last action. Reconnect and check again. Your request will not be charged twice.',
 rate_limited:'Please wait a moment, then check again. Your request is still safe.',
 migration_review:'A grown-up needs to review your original cloud backup before this slot can move online.',
 deleted_source:'The reviewed backup is not available. Your old files have not been changed.',
 journal_damaged:'The pending action needs help. Do not clear browser data; your cloud progress is still safe.',
};
/** Separate from the legacy save hooks: never calls loadSave, persistSave or a disk merge. */
export function OnlineAdventure({accountId,initialScreen='home'}:{accountId:string;initialScreen?:'home'|'room'|'phrases'|'cultivation'}){
 const session=useOnlineProgress(accountId,1);
 const speakingAllowed=useSpeakingAccess(initialScreen==='cultivation');
 return <OnlineGameView session={session} initialScreen={initialScreen} speakingAllowed={speakingAllowed} checkingPalace={speakingAllowed===undefined}/>;
}

/** Also mounted by the isolated, disposable local integration harness. */
export function OnlineGameView({session,initialScreen='home',speakingAllowed=false,checkingPalace=false}:{session:Session;initialScreen?:'home'|'room'|'phrases'|'cultivation';speakingAllowed?:boolean;checkingPalace?:boolean}){
 const slot=1;
 const directIsland=useWorldAvailable();
 const [screen,setScreen]=useState<Screen>(initialScreen);
 const [initialized,setInitialized]=useState(false);
 const state=session.snapshot;
 const model=useMemo(()=>{if(!state?.initialized)return null;try{return projectProgress(state);}catch{return null;}},[state]);
 const confirmed=session.status==='ready',pending=session.status==='saving';
 const submit=async(command:Record<string,unknown>)=>session.submit(command);
 const checking=session.status==='loading'||(session.status==='session'&&['checking','suspended'].includes(session.code));
 if(!state&&checking)return <AdventureLoading/>;
 if(!state||!state.initialized)return <main className={styles.setup}>
  {confirmed&&state&&!state.initialized&&<h1>Start your adventure</h1>}
  {confirmed&&state&&!state.initialized?<><p>Continue from your backup, or start a new adventure if this is your first visit.</p><button disabled={initialized} onClick={()=>{setInitialized(true);void submit({type:'initialize',policy:'server-progress-v1'}).catch(()=>{}).finally(()=>setInitialized(false));}}>Open my adventure</button></>:<Status session={session}/>}
 </main>;
 if(!model)return <main className={styles.setup}><h1>Progress needs a check</h1><p>The server response could not be safely displayed. We have not replaced it with an empty save.</p><button onClick={session.retry}>Check again</button></main>;
 const blocked=!confirmed&&!pending;
 return <>
  <div className={styles.bar}><span role="status">{pending?'Saving…':confirmed||checking?'Cloud saved':'Cloud check needed'} · Version {model.revision}</span><button disabled={!confirmed} onClick={session.retry}>Check cloud</button><button disabled={!confirmed} onClick={()=>setScreen('settings')}>Settings</button></div>
  {blocked&&!checking&&<div className={styles.blocker}><Status session={session}/></div>}
  <div key={session.readEpoch} inert={blocked||pending} hidden={blocked&&!checking} aria-busy={pending}>
   {!model.player||screen==='hero'?<main className={styles.setup}><h1>Create your hero</h1><p>Choose a nickname. It is saved with this cloud slot, never sent to a voice service.</p><HeroSetupForm slot={slot} initial={model.player} blocked={!confirmed} onSave={async profile=>{await submit({type:'profile',name:profile.name,gender:profile.gender});setScreen(initialScreen);}}/>{model.player&&<button onClick={()=>setScreen('home')}>Back to adventure</button>}</main>
   :screen==='cultivation'&&checkingPalace?<AdventureLoading/>
   :screen==='cultivation'&&!speakingAllowed&&initialScreen==='cultivation'?<main><p>This adventure is not available.</p><a href="/play">Main menu</a></main>
   :screen==='home'||(screen==='cultivation'&&!speakingAllowed)?<main className="game-shell adventure-home-screen"><AdventureHome directIsland={directIsland} playerName={model.player.name} onEditHero={()=>setScreen('hero')} onGo={setScreen} onSpiritRoom={()=>setScreen('room')} speakingAllowed={speakingAllowed}/></main>
   :screen==='cultivation'?<OnlinePalace completed={model.completed} onBack={()=>{if(initialScreen==='cultivation')window.location.assign('/play');else setScreen('home');}}/>
   :screen==='room'?<OnlineRoom model={model} submit={submit} onBack={()=>setScreen('home')}/>
   :screen==='phrases'?<PhraseAdventure progress={model.phraseAdventure} onBack={()=>setScreen('home')} onAnswer={async(questionId,answerId)=>{const reply=await submit({type:'phrase_answer',questionId,answerId});if(typeof reply.result?.correct!=='boolean')throw Error('invalid_response');return reply.result.correct;}}/>
   :screen==='settings'?<main className={styles.setup}><h1>Cloud settings</h1><p>Purchases, outfit changes and story answers save when the server confirms them. No two-minute wait.</p><button onClick={()=>setScreen('hero')}>Change your hero</button><Preference label="Music" enabled={model.settings.music} change={()=>submit({type:'preferences',music:!model.settings.music,soundEffects:model.settings.soundEffects})}/><Preference label="Sound effects" enabled={model.settings.soundEffects} change={()=>submit({type:'preferences',music:model.settings.music,soundEffects:!model.settings.soundEffects})}/><p>Your original backups are kept separately.</p><a href="/parents/cloud-save">Original cloud backups</a><button onClick={()=>setScreen('home')}>Back to adventure</button></main>
   :screen==='dashboard'?<main className={styles.setup} lang="zh-Hant"><h1>學習進度</h1><p>此帳號已完成 {allPhraseProgress(model.phraseAdventure).correct} / {allPhraseProgress(model.phraseAdventure).total} 題情境片語練習。</p><p>這是遊戲練習紀錄，不是正式程度評量。沒有錄音、逐字稿或假造的口說成績。</p><button onClick={()=>setScreen('phrases')}>繼續情境練習</button><button onClick={()=>setScreen('home')}>回到冒險</button></main>
   :<main className={styles.setup}><h1>This area is being connected</h1><p>Its rewards are not server-verified yet. Your saved progress is unchanged.</p><button onClick={()=>setScreen('home')}>Back to adventure</button></main>}
  </div>
 </>;
}
function OnlineRoom({model,submit,onBack}:{model:OnlineView;submit:(command:Record<string,unknown>)=>ReturnType<Session['submit']>;onBack:()=>void}){
 const companions=useMemo(()=>roomFriends(model.completed,model.caveFriends),[model.completed,model.caveFriends]);
 const buy=async(kind:string,itemId:string,placement?:number)=>{await submit({type:'purchase',kind,itemId,...(placement!==undefined?{placement}:{})});return true;};
 const room={...model.room,heroGender:model.player?.gender??'boy'};
 return <SharedRoom room={room} playerName={model.player?.name} companions={companions} coins={model.coins} onBack={onBack}
  onBuyAvatar={item=>buy('avatar',item.id)} onBuyAccessory={item=>buy('accessory',item.id)} onBuyBackground={item=>buy('background',item.id)} onBuyDecoration={(item,placement)=>buy('decoration',item.id,placement)}
  onChange={async next=>{const command=roomCommand(room,next);if(command)await submit(command);return true;}}/>;
}
function Preference({label,enabled,change}:{label:string;enabled:boolean;change:()=>Promise<unknown>}){return <button aria-pressed={enabled} onClick={()=>void change().catch(()=>{})}>{label}: {enabled?'On':'Off'}</button>;}
function Status({session}:{session:Session}){
 if(session.status==='loading'||session.status==='saving')return <p role="status">{session.status==='saving'?'Waiting for confirmation…':'Loading your cloud progress…'}</p>;
 if(session.status==='session'&&session.code==='replaced')return <><h1>Your adventure is open on another device</h1><p>This game has stopped. Sign in again to play here.</p><a href="/login">Sign in</a></>;
 if(session.status==='session')return <><h1>Checking your sign-in</h1><p>The game is paused until this account is confirmed. Your old progress is safe.</p><button onClick={()=>location.reload()}>Reload and check</button><a href="/account">Account</a></>;
 return <><h1>Progress is not confirmed</h1><p role="alert">{explanation[session.code]||'We could not confirm your cloud progress. Do not clear browser data. Please check your connection and try again.'}</p><button onClick={session.retry}>Check again</button><a href="/account">Ask a grown-up</a></>;
}
