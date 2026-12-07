"use client";
import {AdventureLoading} from '@/modules/UI/AdventureLoading';
import {notePlayWord} from '../../../outputs/sky-island-preview/rig/playVocabulary.mjs';
import {noteTrailPreview,trailExposure} from '@/modules/PhraseAdventure/trailExposure';
import {useRouter} from 'next/navigation';
import dynamic from 'next/dynamic';
import {UiText} from "@/modules/UI/GameIcon";
import { AdventureHome } from "./AdventureHome";
import {bilingual,ChineseHintsSwitch} from './ChineseHints';
import { normalizePlayerProfile } from '@/modules/Save/playerProfile';
import {roomFriends} from './roomFriends';
import { refillParentTestCoins } from "./parentTestCoins";
import {saveStoryAnswer} from "@/modules/Save/storyCoin";
import { mergeAdventureCredit,withAdventureWallet } from "@/modules/Save/adventureWallet";
import {mergeSpeakingHealthSave} from '@/modules/Save/speakingHealth';
import {mergePhraseProgressSave} from '@/modules/Save/phraseAdventureProgress';
import {StoryTrailAdventure as PhraseAdventure} from '@/modules/PhraseAdventure/StoryTrailAdventure';
import {useSpeakingAccess} from '@/modules/ParentAccess/useSpeakingAccess';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { awardCoins, coins, COIN_KEY } from "@/modules/Save/coins";
import type { CultivationQuest } from "@/modules/Cultivation";
import {SpeakingLevelControl} from '@/modules/Speaking/SpeakingLevelControl';
import {mergeCaveExternalProgress} from './caveRescueSave';
import type { RoomAccessory, RoomAvatar, RoomDecoration } from "@/modules/Room/SharedRoom";
import { purchaseBackground, purchaseDecoration } from "@/modules/Room/catalog";
import { purchaseAccessory } from "@/modules/Room/purchaseAccessory";
import { completeCultivationQuest, listSaveSlots, loadActiveSlot, loadSave, persistSave,
recordCultivationTurn, resetSave, selectSaveSlot, type SaveData, type SaveSlot,
type SaveSlotSummary, type Settings } from "@/modules/Save/storage";
import { setForestMusic } from "@/modules/UI/SoundController";
import {useOnlineAccount} from '@/modules/ServerProgress/ProgressModeBoundary';
const loading=()=> <AdventureLoading/>;
const PlayerSetup=dynamic(()=>import('./PlayerSetup').then(m=>m.PlayerSetup),{loading});
const OriginalParentDashboard=dynamic(()=>import('@/modules/Dashboard/OriginalParentDashboard').then(m=>m.OriginalParentDashboard),{loading});
const CultivationWorld=dynamic(()=>import('@/modules/Cultivation/CultivationWorld').then(m=>m.CultivationWorld),{loading:()=> <AdventureLoading step="palace"/>});
const SharedRoom=dynamic(()=>import('@/modules/Room/SharedRoom').then(m=>m.SharedRoom),{loading});
const OnlineAdventure=dynamic(()=>import('@/modules/ServerProgress/OnlineAdventure').then(m=>m.OnlineAdventure),{loading});
type Screen = "home" | "room" | "settings" | "dashboard" | "cultivation" | "phrases";
const subscribeReady=()=>()=>{};
export function OriginalAdventure({initialScreen='home'}:{initialScreen?:'home'|'room'|'phrases'|'cultivation'}={}) {
  const accountId=useOnlineAccount();
  // Branch before any legacy loadSave/useState initializers can run.
  return accountId?<OnlineAdventure key={accountId} accountId={accountId} initialScreen={initialScreen}/>:<LocalAdventure initialScreen={initialScreen}/>;
}
function LocalAdventure({initialScreen='home'}:{initialScreen?:'home'|'room'|'phrases'|'cultivation'}={}) {
  const ready=useSyncExternalStore(subscribeReady,()=>true,()=>false);
  const router=useRouter();
  const speakingAllowed=useSpeakingAccess(initialScreen==='cultivation');
  const [editingHero,setEditingHero]=useState(false);
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const goHome=()=>{if(initialScreen==='room'||initialScreen==='cultivation'){router.push('/play');return;}setScreen('home');};
  const goRoom=()=>router.push('/room');
  const [activeSlot, setActiveSlot] = useState<SaveSlot>(loadActiveSlot);
  const [save, setRawSave] = useState<SaveData>(() => refillParentTestCoins(loadSave(activeSlot), activeSlot, COIN_KEY));
  const loadedSlotRef=useRef(activeSlot);
  const setSave = useCallback((next: SaveData | ((current: SaveData) => SaveData)) => {
    const slot=activeSlot;if(loadedSlotRef.current!==slot)return;let latest:SaveData|null=null;try{if(localStorage.getItem(`pokemon-adventure-save-v2-slot-${slot}`))latest=loadSave(slot);}catch{}
    // Capture disk once before React can retry an updater in development.
    setRawSave(current => {
      if(loadedSlotRef.current!==slot)return current;
      const merged=mergePhraseProgressSave(mergeSpeakingHealthSave(mergeCaveExternalProgress(mergeAdventureCredit(current,latest),latest),latest),latest);
      const synced=latest?{...merged,player:latest.player,settings:latest.settings,room:(merged.room.islandArmor??null)!==(latest.room.islandArmor??null)?latest.room:merged.room}:merged;
      return refillParentTestCoins(typeof next === "function" ? next(synced) : next, slot, COIN_KEY);
    });
  }, [activeSlot]);
  // Parent Test is a replenishing test wallet; never refill a child's slot.
  useEffect(() => {
    if (activeSlot !== "test" || loadActiveSlot() !== "test") return;
    persistSave(save, "test");
  }, [save, activeSlot]);
  useEffect(()=>{
    const refresh=()=>{try{if(!localStorage.getItem(`pokemon-adventure-save-v2-slot-${activeSlot}`))return;const latest=loadSave(activeSlot);setSave(current=>({...mergeSpeakingHealthSave(mergeCaveExternalProgress(mergeAdventureCredit(current,latest),latest),latest),settings:latest.settings,room:(current.room.islandArmor??null)!==(latest.room.islandArmor??null)?latest.room:current.room}));}catch{}};
    const storage=(event:StorageEvent)=>{if(event.key===`pokemon-adventure-save-v2-slot-${activeSlot}`)refresh();};
    window.addEventListener('storage',storage);window.addEventListener('focus',refresh);
    return()=>{window.removeEventListener('storage',storage);window.removeEventListener('focus',refresh);};
  },[activeSlot, setSave]);
  const roomCompanions=useMemo(()=>roomFriends(save.cultivation.completed),[save.cultivation.completed]);

  const updateSave = useCallback((next: SaveData) => {
    const slot=activeSlot;if(loadedSlotRef.current!==slot)return;let latest:SaveData|null=null;try{if(localStorage.getItem(`pokemon-adventure-save-v2-slot-${slot}`))latest=loadSave(slot);}catch{}
    const merged=mergePhraseProgressSave(mergeSpeakingHealthSave(mergeCaveExternalProgress(mergeAdventureCredit(next,latest),latest),latest),latest);setSave(merged);persistSave(merged,slot);
  }, [setSave,activeSlot]);


  const changeSettings = (settings: Settings) => updateSave({ ...save, settings });
  if(!ready)return <AdventureLoading/>;
  const player=normalizePlayerProfile(save.player);
  if((!player||editingHero)&&screen!=='settings'&&screen!=='dashboard')return <PlayerSetup slot={activeSlot} onBack={player?()=>setEditingHero(false):undefined} onHelp={()=>setScreen('settings')} onComplete={(slot,next)=>{selectSaveSlot(slot);loadedSlotRef.current=slot;setActiveSlot(slot);setRawSave(next);setEditingHero(false);setScreen(initialScreen);}}/>;
  if (screen === "home") return <main className="game-shell adventure-home-screen"><ForestDecor /><AdventureHome chinese={save.settings.chineseAssistance===true} onChineseChange={value=>changeSettings({...save.settings,chineseAssistance:value})} speakingAllowed={speakingAllowed} playerName={player?.name} returning={Object.keys(save.phraseAdventure?.questions??{}).length>0} onGo={setScreen} onSpiritRoom={goRoom} /></main>;
  if (screen === "dashboard") return <OriginalParentDashboard speakingAllowed={speakingAllowed} onSpeaking={()=>setScreen('cultivation')} onPhrases={()=>setScreen('phrases')} save={save} slot={String(activeSlot)} onBack={goHome} />;
  if (screen === "phrases") return <PhraseAdventure key={String(activeSlot)} phonicsSaveKey={'local:'+String(activeSlot)} onStudyWords={words=>noteTrailPreview(String(activeSlot),words)} onWordAnswer={(word,ok)=>notePlayWord(String(activeSlot),word,ok?"right":"miss")} chinese={save.settings.chineseAssistance===true} onChineseChange={value=>changeSettings({...save.settings,chineseAssistance:value})} progress={save.phraseAdventure} onBack={goHome} onAnswer={(id,answer)=>withAdventureWallet(String(activeSlot),()=>{
    if(loadedSlotRef.current!==activeSlot)throw Error('Save slot changed');
    const result=saveStoryAnswer(loadSave(activeSlot),String(activeSlot),id,answer);
    persistSave(result.save,activeSlot);setRawSave(result.save);return result.correct;
  })}/>;
  if (screen === "cultivation") {
    if(speakingAllowed===undefined)return <AdventureLoading step="access"/>;
    if(!speakingAllowed)return <main className="game-shell"><section className="settings-card"><h1>This mode is not available.</h1><button onClick={goHome}>Back to your adventure</button></section></main>;
    return (
      <CultivationWorld
        saveSlot={activeSlot}
        speakingLevel={save.settings.speakingLevel??1}
        progress={save.cultivation}
        microphoneVolume={save.settings.microphoneVolume}
        microphoneDeviceId=""
        onMainMenu={goHome}
        onRoom={goRoom}
        onDashboard={() => { setScreen("dashboard"); }}
        onAnswer={(quest, assessment) => {
          setSave((current) => {
            const nextSave = recordCultivationTurn(current, quest.id, assessment, quest.targetWords);
            persistSave(nextSave,activeSlot);
            return nextSave;
          });
        }}
        onComplete={(quest: CultivationQuest) => {
          setSave((current) => {
            const nextSave = awardCoins(completeCultivationQuest(current, quest.id, quest.reward.name), current.cultivation.completed[quest.id] ? 4 : 8);
            persistSave(nextSave,activeSlot);
            return nextSave;
          });
        }}
      />
    );
  }

  if (screen === "room") {
    return <SharedRoom room={{...save.room,heroGender:player?.gender||'boy'}} playerName={player?.name} companions={roomCompanions} coins={coins(save)} onBack={goHome} trailVocabulary={Object.keys(trailExposure(String(activeSlot),save.phraseAdventure).words)} onVocabulary={(word, outcome)=>{notePlayWord(String(activeSlot),word,outcome);if(outcome!=="miss")noteTrailPreview(String(activeSlot),[word]);}} onBuyAvatar={(avatar: RoomAvatar) => {
      setSave((current) => {
        const unlockedAvatarIds = current.room.unlockedAvatarIds ?? ["forest-explorer"];
        if (unlockedAvatarIds.includes(avatar.id) || coins(current) < avatar.cost) return current;
        const nextSave = { ...current, missions: { ...current.missions, inventory: { ...current.missions.inventory, [COIN_KEY]: coins(current) - avatar.cost } }, room: { ...current.room, avatarId: avatar.id, unlockedAvatarIds: [...unlockedAvatarIds, avatar.id] } };
        persistSave(nextSave,activeSlot);
        return nextSave;
      });
    }} onBuyAccessory={(accessory: RoomAccessory) => {
      setSave((current) => {
        const purchase=purchaseAccessory(current.room,coins(current),accessory.id);
        if(!purchase)return current;
        const nextSave = {
          ...current,
          missions: { ...current.missions, inventory: { ...current.missions.inventory, [COIN_KEY]: purchase.coins } },
          room: purchase.room,
        };
        persistSave(nextSave,activeSlot);
        return nextSave;
      });
    }} onBuyDecoration={(decoration: RoomDecoration, slot: number) => {
      setSave((current) => {
        const purchase = purchaseDecoration(current.room, coins(current), decoration.id, slot);
        if (!purchase) return current;
        const nextSave = {
          ...current,
          missions: { ...current.missions, inventory: { ...current.missions.inventory, [COIN_KEY]: purchase.coins } },
          room: purchase.room,
        };
        persistSave(nextSave,activeSlot);
        return nextSave;
      });
    }} onBuyBackground={(requested) => {
      setSave(current => {
        const purchase = purchaseBackground(current.room, coins(current), requested.id);
        if (!purchase) return current;
        const nextSave = { ...current, missions: { ...current.missions, inventory: { ...current.missions.inventory, [COIN_KEY]: purchase.coins } }, room: purchase.room };
        persistSave(nextSave,activeSlot);
        return nextSave;
      });
    }} onChange={(room) => {
      setSave((current) => {
        const nextSave = { ...current, room };
        persistSave(nextSave,activeSlot);
        return nextSave;
      });
    }} />;
  }

  return (
    <SettingsScreen
      settings={save.settings}
      speakingAllowed={speakingAllowed}
      activeSlot={activeSlot}
      slots={listSaveSlots()}
      coins={coins(save)}
      onRefillTestCoins={() => {
        if (activeSlot !== "test" || loadActiveSlot() !== "test") return;
        const next = refillParentTestCoins(save, activeSlot, COIN_KEY);
        persistSave(next, "test");
        setSave(next);
      }}
      onChange={changeSettings}
      onBack={goHome}
      onEditHero={player?()=>{setEditingHero(true);setScreen("home");}:undefined}
      onSelectSlot={(slot) => {
        setForestMusic(false);
        selectSaveSlot(slot);
        loadedSlotRef.current=slot;
        setActiveSlot(slot);
        setRawSave(refillParentTestCoins(loadSave(slot),slot,COIN_KEY));
      }}
      onReset={() => { setSave(resetSave(activeSlot)); setForestMusic(false); }}
    />
  );
}

function TopBar({ title, onBack, chinese=false }: { title: React.ReactNode; onBack: () => void;chinese?:boolean }) {
  return <header className="top-bar"><button onClick={onBack} aria-label={chinese?'Back · 返回':'Back'}>‹</button><h1>{title}</h1></header>;
}

function ForestDecor() {
  return (
    <div className="forest-decor" aria-hidden="true">
      <div className="sky-glow" /><div className="far-trees" /><div className="near-trees" />
      <span className="leaf leaf--1">◆</span><span className="leaf leaf--2">◆</span><span className="leaf leaf--3">◆</span>
      <span className="firefly firefly--1" /><span className="firefly firefly--2" /><span className="firefly firefly--3" />
    </div>
  );
}

function SettingsScreen({ settings, speakingAllowed=false, activeSlot, slots, coins, onRefillTestCoins, onChange, onBack, onEditHero, onSelectSlot, onReset }: {
  settings: Settings;
  speakingAllowed?:boolean;
  activeSlot: SaveSlot;
  slots: SaveSlotSummary[];
  coins: number;
  onRefillTestCoins: () => void;
  onChange: (settings: Settings) => void;
  onBack: () => void;
  onEditHero?: () => void;
  onSelectSlot: (slot: SaveSlot) => void;
  onReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const chinese=settings.chineseAssistance===true;
  const t=(en:string,zh:string)=>bilingual(chinese,en,zh);
  const percentage = useMemo(() => Math.round(settings.microphoneVolume * 100), [settings.microphoneVolume]);
  return (
    <main className="game-shell settings-screen">
      <TopBar title={t('Settings','設定')} onBack={onBack} chinese={chinese} />
      <section className="settings-card">
        <div className="setting-row"><ChineseHintsSwitch enabled={chinese} onChange={value=>onChange({...settings,chineseAssistance:value})}/></div>
        {onEditHero&&<div className="setting-row"><strong>{t('Your hero','你的角色')}</strong><button type="button" onClick={onEditHero}>{t('Change your hero','修改角色')}</button></div>}
        {slots.length>1&&<div className="save-files">
          <h2>{t('Save Files','存檔')}</h2>
          <div className="save-slots">
            {slots.map((slot) => (
              <button
                className={`save-slot ${slot.slot === "test" ? "save-slot--test" : ""} ${slot.slot === activeSlot ? "save-slot--active" : ""}`}
                key={slot.slot}
                onClick={() => onSelectSlot(slot.slot)}
              >
                <strong><UiText text={slot.slot === "test" ? "🧪 Parent Test" : `Save ${slot.slot}`}/></strong>
                <span>{slot.slot === "test"
                  ? (slot.isEmpty ? "Separate test data" : "Saved adventure")
                  : (slot.isEmpty ? "New Adventure" : "Saved adventure")}</span>
                <small>{slot.slot === activeSlot ? "● Playing" : "Load"}</small>
              </button>
            ))}
          </div>
        </div>}
        {speakingAllowed&&<><div className="microphone-system-note"><div><strong>Microphone input</strong><small>Only used in Speaking mode.</small></div></div><SpeakingLevelControl value={settings.speakingLevel} onChange={speakingLevel=>onChange({...settings,speakingLevel})}/></>}
        {activeSlot === "test" && <div className="setting-row">
          <div><strong>Parent Test coins · Unlimited</strong><span role="status"> {coins.toLocaleString("en-US")} coins · Automatically refills after spending.</span></div>
          <button onClick={onRefillTestCoins} disabled={coins >= 10_000}>Refill to 10,000 coins</button>
        </div>}
        {speakingAllowed&&<div className="setting-row setting-row--slider">
          <div><span className="setting-icon">●</span><label htmlFor="mic-volume">Microphone volume</label></div>
          <output>{percentage}%</output>
          <input id="mic-volume" type="range" min="0.4" max="1.6" step="0.1" value={settings.microphoneVolume} onChange={(event) => onChange({ ...settings, microphoneVolume: Number(event.target.value) })} />
        </div>}
        <Toggle label={chinese?'Music · 音樂':'Music'} icon="♫" checked={settings.music} onChange={(music) => { onChange({ ...settings, music }); setForestMusic(music); }} />
        <Toggle label={chinese?'Sound effects · 音效':'Sound effects'} icon="♪" checked={settings.soundEffects} onChange={(soundEffects) => onChange({ ...settings, soundEffects })} />
        <div className="setting-row reset-row">
          <div><span className="setting-icon">↻</span><span>{t('Reset save','重設存檔')}</span></div>
          <button className={confirming ? "confirm-reset" : ""} onClick={() => {
            if (confirming) { onReset(); setConfirming(false); }
            else setConfirming(true);
          }}>{confirming ? t('Confirm reset','確認重設') : t('Reset','重設')}</button>
        </div>
        {confirming && <p className="reset-note">{t('This resets this save. Export a backup first.','這會重設目前的存檔。請先匯出備份。')}</p>}
      </section>
    </main>
  );
}

function Toggle({ label, icon, checked, onChange }: { label: string; icon: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="setting-row">
      <div><span className="setting-icon"><UiText text={icon}/></span><span>{label}</span></div>
      <button className={`toggle ${checked ? "toggle--on" : ""}`} role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>
    </div>
  );
}

