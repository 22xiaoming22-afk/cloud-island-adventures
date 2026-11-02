"use client";
import {useRouter} from 'next/navigation';
import {UiText} from "@/modules/UI/GameIcon";
import { AdventureHome } from "./AdventureHome";
import { PlayerSetup } from './PlayerSetup';
import { normalizePlayerProfile } from '@/modules/Save/playerProfile';
import { withRoomMotion } from "./roomCompanionMotion";
import { refillParentTestCoins } from "./parentTestCoins";
import { mergeAdventureCredit } from "@/modules/Save/adventureWallet";
import {mergeSpeakingHealthSave} from '@/modules/Save/speakingHealth';
import {mergePhraseProgressSave} from '@/modules/Save/phraseAdventureProgress';
import {PhraseAdventure} from '@/modules/PhraseAdventure/PhraseAdventure';
import {useSpeakingAccess} from '@/modules/ParentAccess/useSpeakingAccess';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { awardCoins, coins, COIN_KEY } from "@/modules/Save/coins";
import { OriginalParentDashboard } from "@/modules/Dashboard/OriginalParentDashboard";
import { CULTIVATION_QUESTS, CultivationWorld, type CultivationQuest } from "@/modules/Cultivation";
import {SpeakingLevelControl} from '@/modules/Speaking/SpeakingLevelControl';
import {CAVE_QUESTS} from '@/modules/Cultivation/caveContent';
import {mergeCaveExternalProgress} from './caveRescueSave';
import { SharedRoom, type RoomAccessory, type RoomAvatar, type RoomCompanion, type RoomDecoration } from "@/modules/Room/SharedRoom";
import { purchaseBackground, purchaseDecoration } from "@/modules/Room/catalog";
import { purchaseAccessory } from "@/modules/Room/purchaseAccessory";
import { completeCultivationQuest, listSaveSlots, loadActiveSlot, loadSave, persistSave,
recordCultivationTurn, resetSave, selectSaveSlot, type SaveData, type SaveSlot,
type SaveSlotSummary, type Settings } from "@/modules/Save/storage";
import { setForestMusic } from "@/modules/UI/SoundController";
type Screen = "home" | "room" | "settings" | "dashboard" | "cultivation" | "phrases";
const subscribeReady=()=>()=>{};
export function OriginalAdventure({initialScreen='home'}:{initialScreen?:'home'|'room'|'phrases'}={}) {
  const ready=useSyncExternalStore(subscribeReady,()=>true,()=>false);
  const router=useRouter();
  const speakingAllowed=useSpeakingAccess();
  const [editingHero,setEditingHero]=useState(false);
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const goHome=()=>{if(initialScreen==='room'){router.push('/play');return;}setScreen('home');};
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
  const roomCompanions = useMemo<RoomCompanion[]>(() => {
    const spiritRoomImages: Record<string, string> = {
      "Cloud Fox": "/assets/room/companions/cloud-fox-v2.png",
      "Moon Bunny": "/assets/room/companions/moon-bunny-v2.png",
      "Leaf Deer": "/assets/room/companions/leaf-deer-v2.png",
      "Fire Bird": "/assets/room/companions/fire-bird-v2.png",
      "Bamboo Panda": "/assets/room/companions/bamboo-panda-v2.png",
      "Lantern Lynx": "/assets/room/companions/lantern-lynx-v2.png",
      "River Turtle": "/assets/room/companions/river-turtle-v2.png",
      "Cloud Pup": "/assets/room/companions/cloud-pup-v2.png",
      "Stone Cub": "/assets/room/companions/stone-cub-v2.png",
      "Dew Frog": "/assets/room/companions/dew-frog-v2.png",
      "Star Cat": "/assets/room/companions/star-cat-v2.png",
      "Wind Crane": "/assets/room/companions/wind-crane-v2.png",
      "Peach Panda": "/assets/room/companions/peach-panda-v2.png",
      "Pearl Koi": "/assets/room/companions/pearl-koi-v2.png",
      "Snow Lamb": "/assets/room/companions/snow-lamb-v2.png",
      "Amber Beetle": "/assets/room/companions/amber-beetle-v2.png",
      "Plum Turtle": "/assets/room/companions/plum-turtle-v2.png",
      "Mist Otter": "/assets/room/companions/mist-otter-v2.png",
      "Jade Owl": "/assets/room/companions/jade-owl-v2.png",
    };
    const spiritFriends = [...CULTIVATION_QUESTS,...CAVE_QUESTS]
      .filter((quest) => (save.cultivation.completed[quest.id] ?? 0) > 0)
      .filter((quest, index, list) => list.findIndex((candidate) => candidate.beastName === quest.beastName) === index)
      .map((quest) => ({ id: quest.beastName==='Glowtail'?'spirit:glowtail':`spirit:${quest.id}`, name: quest.beastName, image: spiritRoomImages[quest.beastName] ?? quest.beastImage, world: "Immortal" as const, blendDarkBackground: quest.beastName === "Snow Lamb" }));
    // Requested room guest only; never grants rescue progress or rewards.
    const cloudFoxGuest: RoomCompanion[] = spiritFriends.some(friend => friend.name === "Cloud Fox") ? [] : [{ id: "guest:cloud-fox", name: "Cloud Fox", image: spiritRoomImages["Cloud Fox"], world: "Immortal" }];
    return [...spiritFriends, ...cloudFoxGuest].map(withRoomMotion);
  }, [save.cultivation.completed]);

  const updateSave = useCallback((next: SaveData) => {
    const slot=activeSlot;if(loadedSlotRef.current!==slot)return;let latest:SaveData|null=null;try{if(localStorage.getItem(`pokemon-adventure-save-v2-slot-${slot}`))latest=loadSave(slot);}catch{}
    const merged=mergePhraseProgressSave(mergeSpeakingHealthSave(mergeCaveExternalProgress(mergeAdventureCredit(next,latest),latest),latest),latest);setSave(merged);persistSave(merged,slot);
  }, [setSave,activeSlot]);


  const changeSettings = (settings: Settings) => updateSave({ ...save, settings });
  if(!ready)return <main className="game-shell" aria-busy="true"><p>Getting your adventure ready…</p></main>;
  const player=normalizePlayerProfile(save.player);
  if((!player||editingHero)&&screen!=='settings'&&screen!=='dashboard')return <PlayerSetup slot={activeSlot} onBack={player?()=>setEditingHero(false):undefined} onHelp={()=>setScreen('settings')} onComplete={(slot,next)=>{selectSaveSlot(slot);loadedSlotRef.current=slot;setActiveSlot(slot);setRawSave(next);setEditingHero(false);setScreen(initialScreen);}}/>;
  if (screen === "home") return <main className="game-shell adventure-home-screen"><ForestDecor /><AdventureHome speakingAllowed={speakingAllowed} playerName={player?.name} onEditHero={()=>setEditingHero(true)} onGo={setScreen} onSpiritRoom={goRoom} /></main>;
  if (screen === "dashboard") return <OriginalParentDashboard speakingAllowed={speakingAllowed} onSpeaking={()=>setScreen('cultivation')} onPhrases={()=>setScreen('phrases')} save={save} onBack={goHome} />;
  if (screen === "phrases") return <PhraseAdventure key={String(activeSlot)} progress={save.phraseAdventure} onBack={goHome} onProgress={progress=>{
    setSave(current=>{
      const next=mergePhraseProgressSave({...current,phraseAdventure:progress},current);
      persistSave(next,activeSlot);return next;
    });
  }}/>;
  if (screen === "cultivation") {
    if(!speakingAllowed)return <main className="game-shell"><section className="settings-card"><h1>This mode is not available.</h1><button onClick={goHome}>Back to your adventure</button></section></main>;
    return (
      <CultivationWorld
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
    return <SharedRoom room={{...save.room,heroGender:player?.gender||'boy'}} playerName={player?.name} companions={roomCompanions} coins={coins(save)} onBack={goHome} onBuyAvatar={(avatar: RoomAvatar) => {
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

function TopBar({ title, onBack }: { title: string; onBack: () => void }) {
  return <header className="top-bar"><button onClick={onBack} aria-label="Back">‹</button><h1>{title}</h1></header>;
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

function SettingsScreen({ settings, speakingAllowed=false, activeSlot, slots, coins, onRefillTestCoins, onChange, onBack, onSelectSlot, onReset }: {
  settings: Settings;
  speakingAllowed?:boolean;
  activeSlot: SaveSlot;
  slots: SaveSlotSummary[];
  coins: number;
  onRefillTestCoins: () => void;
  onChange: (settings: Settings) => void;
  onBack: () => void;
  onSelectSlot: (slot: SaveSlot) => void;
  onReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const percentage = useMemo(() => Math.round(settings.microphoneVolume * 100), [settings.microphoneVolume]);
  return (
    <main className="game-shell settings-screen">
      <TopBar title="Settings" onBack={onBack} />
      <section className="settings-card">
        <div className="save-files">
          <h2>Save Files</h2>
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
        </div>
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
        <Toggle label="Music" icon="♫" checked={settings.music} onChange={(music) => { onChange({ ...settings, music }); setForestMusic(music); }} />
        <Toggle label="Sound effects" icon="♪" checked={settings.soundEffects} onChange={(soundEffects) => onChange({ ...settings, soundEffects })} />
        <div className="setting-row reset-row">
          <div><span className="setting-icon">↻</span><span>Reset save</span></div>
          <button className={confirming ? "confirm-reset" : ""} onClick={() => {
            if (confirming) { onReset(); setConfirming(false); }
            else setConfirming(true);
          }}>{confirming ? "Confirm reset" : "Reset"}</button>
        </div>
        {confirming && <p className="reset-note">This resets this save. Export a backup first.</p>}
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

