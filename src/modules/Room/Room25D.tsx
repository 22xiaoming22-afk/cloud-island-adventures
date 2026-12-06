"use client";


import {UiText} from "@/modules/UI/GameIcon";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createSanctuary, type SanctuaryController, type SanctuaryZone } from "./storybookScene";
import { EMPTY_ACCESSORIES, ROOM_ACCESSORIES, ROOM_AVATARS, ROOM_BACKGROUNDS, switchRoomTheme, ownedAppearance, type SharedRoomProps, type RoomAccessorySlot, type RoomDecoration } from "./catalog";
import { isReleasedGear } from "./archivedGear";
import { DecorationCollection } from "./DecorationCollection";
import { SanctuarySound } from "./sanctuarySound";
import { drawShoeLayer } from "./shoeLayers";
import { OutfitThumbnail } from "./OutfitThumbnail";
import { SPIRIT_CHARMS, createSpiritCharm } from "./spiritCharms";
import { toggleEquipmentPreview, clearEquipmentPreview, type EquipmentPreview } from "./equipmentPreview";
import {confirmAction,type ConfirmableAction} from '@/modules/ServerProgress/acknowledgement.mjs';
import {RoomListening} from './RoomListening';
import {spiritWordCue} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {nextRoomQuest} from './roomQuest';
import {roomSpeechTurn} from './roomItemSpeech.mjs';
import lesson from './RoomListening.module.css';
import {catalogueThumbnail} from "./catalogueThumbnail";
import {thumbnailLoading,useShelfArt} from "./useShelfArt";

const ZONES: { id: SanctuaryZone; name: string; icon: string; hint: string }[] = [
  { id: "wardrobe", name: "Wardrobe", icon: "👕", hint: "Choose your adventure outfit." },
  { id: "weapons", name: "Weapons", icon: "⚔", hint: "Choose what to carry." },
  { id: "accessories", name: "Accessories", icon: "✧", hint: "Find a little finishing touch." },
  { id: "shop", name: "Shop", icon: "◇", hint: "Try anything. Buy it with your game coins." },
  { id: "furniture", name: "Room", icon: "⌂", hint: "Your room collection and saved places." },
  { id: "friends", name: "Friends", icon: "🐾", hint: "Choose a friend from your collection." },
];

function ShoeArt({image}: {image:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const art = new window.Image();
    art.onload = () => {
      const context = ref.current?.getContext("2d");
      if (!active || !context) return;
      context.clearRect(0,0,210,86);
      context.save(); context.translate(-180,-436); drawShoeLayer(context,art,0); context.restore();
    };
    art.src = image;
    return () => { active = false; };
  },[image]);
  return <canvas ref={ref} width={210} height={86} style={{width:86,height:40,alignSelf:"center"}} aria-label="Pair of shoes" role="img" />;
}

function CharmArt({id}: {id:string}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{const node=createSpiritCharm(id);ref.current?.append(node);return ()=>node.remove();},[id]);
  return <div ref={ref} className="spirit-charm-preview" aria-hidden="true" />;
}
function CatalogueArt({image, name, index, roomCover=false}:{image:string;name:string;index:number;roomCover?:boolean}){
  const thumb=catalogueThumbnail(image),[failed,setFailed]=useState<string|null>(null);
  const useThumb=thumb!==null&&thumb!==failed;
  return <Image unoptimized={useThumb} src={useThumb?thumb:image} alt={name}
    width={roomCover?320:144} height={roomCover?180:144}
    {...thumbnailLoading(index,2)} onError={useThumb?()=>setFailed(thumb):undefined} />;
}
function ItemArt({id,image,index}: {id:string;image:string;index:number}) {
  const [failed,setFailed]=useState(false);
  if (SPIRIT_CHARMS.includes(id)) return <CharmArt id={id} />;
  const outfit=ROOM_AVATARS.some(item => item.id === id);
  if(!failed)return <Image unoptimized src={`/assets/room/room-preview-v1/${id}.webp`} alt="" width={120} height={164} className={outfit?"outfit-thumbnail":undefined} {...thumbnailLoading(index)} onError={()=>setFailed(true)} />;
  // Rollout/cache safety: an old asset host can still show the catalogue art.
  if (outfit) return <OutfitThumbnail id={id} image={image} />;
  if (id === "leaf-headband" || id === "cloud-crown") return <span className="fitted-crown-art" style={{backgroundImage:`url(${image})`,backgroundPosition:id === "leaf-headband" ? "left top" : "left bottom"}} aria-hidden="true" />;
  if (ROOM_ACCESSORIES.some(item => item.id === id && item.slot === "shoes")) return <ShoeArt image={image} />;
  if (["moon-tiara","phoenix-circlet"].includes(id)) return <span className="fitted-crown-art" style={{backgroundImage:`url(${image})`,backgroundPosition:id==="moon-tiara"?"left top":"left bottom"}} aria-hidden="true" />;
  return <Image src={image} alt="" width={86} height={100} />;
}

export default function Room25D({ room, playerName, companions, coins, onBack, onChange, onBuyAvatar, onBuyAccessory, onBuyDecoration, onBuyBackground, trailVocabulary, onVocabulary }: SharedRoomProps) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SanctuaryController | null>(null);
  const sound = useRef<SanctuarySound | null>(null);
  const [notice, setNotice] = useState("");
  const [roomWordNotice,setRoomWordNotice]=useState<{text:string}|null>(null);
  const voice=useRef<HTMLAudioElement|null>(null),furnitureTap=useRef<(item:RoomDecoration)=>void>(()=>{}),friendTap=useRef<()=>void>(()=>{});
  const lastRoomWord=useRef<{id:string;sentence:boolean}|null>(null);
  const [visitorQuest,setVisitorQuest]=useState<ReturnType<typeof nextRoomQuest>|null>(null);
  const stopVoice=useCallback(()=>{voice.current?.pause();voice.current=null;},[]);
  const playVoice=useCallback((url:string,heard?:()=>void,following?:string)=>{
    stopVoice();if(document.hidden||document.documentElement.dataset.parentSessionPaused==='true')return;
    const player=new Audio(url);player.setAttribute('playsinline','');voice.current=player;
    if(following)player.onended=()=>{if(voice.current!==player||document.hidden)return;player.onended=null;player.src=following;void player.play().catch(()=>{});};
    void player.play().then(()=>{if(voice.current===player)heard?.();},()=>{if(voice.current===player){lastRoomWord.current=null;setNotice('Tap again to hear it.');}});
  },[stopVoice]);
  const selectZone = useRef<(zone: SanctuaryZone) => void>(() => {});
  const closeButton = useRef<HTMLButtonElement>(null);
  const panelScroll=useRef<HTMLDivElement>(null);
  const [zone, setZone] = useState<SanctuaryZone>("overview");
  const [loadPercent,setLoadPercent]=useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [muted, setMuted] = useState(true);
  const [equipmentPreview, setEquipmentPreview] = useState<EquipmentPreview>({});
  const previewId = Object.keys(equipmentPreview).length > 0;
  const isPreviewed = (id: string) => Object.values(equipmentPreview).includes(id);
  const [filter, setFilter] = useState<"all" | "outfits" | RoomAccessorySlot>("all");
  const actionPending=useRef(false);
  const [pending,setPending]=useState(false);
  const [decorationSlot, setDecorationSlot] = useState(0);
  const [decorPreview, setDecorPreview] = useState<string | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<string | null>(null);
  const [shopSection, setShopSection] = useState<"gear" | "rooms" | "furniture" | "toys">("gear");
  const showGear = zone !== "shop" || shopSection === "gear";
  const safe = ownedAppearance(room);
  const { outfit, ...previewGear } = equipmentPreview;
  const displayed = { avatarId: outfit ?? safe.avatarId, gear: { ...safe.gear, ...previewGear }, previewHand: Boolean(previewGear.hand) };
  const displayedKey = JSON.stringify(displayed);
  const avatar = ROOM_AVATARS.find(item => item.id === displayed.avatarId)!;
  const panelOpen = zone !== "overview";
  const equipmentPanelOpen = showGear && !["overview", "furniture", "friends"].includes(zone);
  const slotNames = { head: "Headwear", hand: "Hand gear", back: "Back", aura: "Spirit charms", shoes: "Shoes" };

  useEffect(() => {
    selectZone.current = value => {
      if(actionPending.current)return;
      setZone(value); setRoomWordNotice(null); if (["overview", "furniture", "friends"].includes(value)) setEquipmentPreview({}); setPreviewTheme(null); setDecorPreview(null);
      setFilter(value === "wardrobe" ? "outfits" : value === "weapons" ? "hand" : "all");
      controller.current?.focus(value); sound.current?.chime("tap");
    };
  });
  useEffect(() => {
    if (!host.current) return;
    let mounted = true;
    sound.current = new SanctuarySound();
    try {
      const instance = createSanctuary(host.current, value => selectZone.current(value), () => { if (mounted) setError(true); },item=>furnitureTap.current(item),()=>friendTap.current(),value=>{if(mounted)setLoadPercent(value);});
      controller.current = instance;
      instance.ready.then(() => { if (mounted) setLoading(false); }).catch(() => { if (mounted) { setLoading(false); setError(true); } });
    } catch { queueMicrotask(() => { if (mounted) { setLoading(false); setError(true); } }); }
    return () => { mounted = false; controller.current?.dispose(); controller.current = null; sound.current?.dispose(); sound.current = null; };
  }, [attempt]);
  useEffect(() => { try { controller.current?.appearance(JSON.parse(displayedKey)); } catch { queueMicrotask(() => setError(true)); } }, [displayedKey, loading]);
  useEffect(() => { controller.current?.playerName(playerName); }, [playerName, attempt]);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 2600); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => { if(!roomWordNotice)return;const timer=window.setTimeout(()=>setRoomWordNotice(null),3400);return ()=>clearTimeout(timer); }, [roomWordNotice]);
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key === "Escape"&&!actionPending.current) selectZone.current("overview"); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, []);
  useEffect(() => { if (panelOpen) closeButton.current?.focus({ preventScroll: true }); }, [panelOpen]);
  useEffect(()=>{
    const hidden=()=>{if(document.hidden)stopVoice();};
    document.addEventListener('visibilitychange',hidden);document.addEventListener('parent-session-state',stopVoice);
    return()=>{stopVoice();document.removeEventListener('visibilitychange',hidden);document.removeEventListener('parent-session-state',stopVoice);};
  },[stopVoice]);

  const tell = (text: string, purchase = false) => { setNotice(text); sound.current?.chime(purchase ? "buy" : "wear"); };
  // Equipping and previewing are appearance changes, never camera commands.
  useEffect(() => { controller.current?.zoom(closeUp); }, [closeUp, attempt]);
  async function commit(action:ConfirmableAction,success='',purchase=false){
    if(actionPending.current)return false;
    actionPending.current=true;setPending(true);setNotice('Saving…');
    try{return await confirmAction(action,tell,success,purchase);}
    finally{actionPending.current=false;setPending(false);}
  }
  const doPreview = (id: string) => { setEquipmentPreview(current => toggleEquipmentPreview(current, id)); sound.current?.chime("tap"); };
  const open = (value: SanctuaryZone) => selectZone.current(value);
  const gearItems = ROOM_ACCESSORIES.filter(item => {
    if (!showGear || !isReleasedGear(item.id,item.slot)) return false;
    if (zone === "wardrobe") return false;
    if (zone === "weapons" && item.slot !== "hand") return false;
    if (zone === "accessories" && item.slot === "hand") return false;
    if (filter !== "all" && filter !== item.slot) return false;
    return zone === "shop" || room.unlockedAccessoryIds.includes(item.id);
  });
  const outfitItems = showGear && ["wardrobe", "hero", "shop"].includes(zone) && (filter === "all" || filter === "outfits") ? ROOM_AVATARS.filter(item => isReleasedGear(item.id,"outfit") && (zone === "shop" ? item.id !== "waterfall-jade-armor" : room.unlockedAvatarIds.includes(item.id))) : [];
  const shelfKey=zone+':'+shopSection+':'+filter+':'+(zone==='friends'?companions.map(item=>item.id):[...outfitItems,...gearItems].map(item=>item.id)).join(',');
  const showThumbnail=useShelfArt(panelScroll,shelfKey,"data-room-art");
  const heading = zone === "hero" ? "Your backpack" : ZONES.find(item => item.id === zone)?.name;
  const friend = companions.find(item => item.id === room.companionId);
  const startQuest=()=>{if(!friend||actionPending.current||visitorQuest)return;lastRoomWord.current=null;setRoomWordNotice(null);const questions=nextRoomQuest(trailVocabulary);setVisitorQuest(questions);const cue=spiritWordCue(friend.name);if(cue)playVoice(cue.audio,cue.group!==3?()=>onVocabulary?.(cue.word,'heard'):undefined,questions[0].audio);else playVoice(questions[0].audio);};
  const hearItem=(item:RoomDecoration)=>{
    if(actionPending.current||visitorQuest||document.hidden||document.documentElement.dataset.parentSessionPaused==='true')return;
    const turn=roomSpeechTurn(item,lastRoomWord.current);
    if(!turn)return;
    lastRoomWord.current=turn.next;
    const {word,url,text}=turn.cue;
    if(word||item.id==='cushion'){setNotice('');setRoomWordNotice({text});}
    else{setRoomWordNotice(null);setNotice(text);}
    playVoice(url,word?()=>onVocabulary?.(word,'heard'):undefined);
  };
  useEffect(()=>{
    furnitureTap.current=hearItem;
    friendTap.current=startQuest;
  });
  useEffect(() => { controller.current?.room(room, friend, previewTheme); }, [room, friend, previewTheme, loading]);
  useEffect(() => { controller.current?.decorationPreview(decorPreview, decorationSlot, zone === "furniture" || (zone === "shop" && ["furniture", "toys"].includes(shopSection))); }, [decorPreview, decorationSlot, room, friend, previewTheme, loading, zone, shopSection]);

  return <main className={`sanctuary sanctuary--storybook ${panelOpen ? "sanctuary--panel" : ""}${equipmentPanelOpen ? " sanctuary--equipment-panel" : ""}`}>
    <header className="sanctuary-topbar">
      <button className="sanctuary-back" disabled={pending} onClick={onBack} aria-label="Return to main menu">‹ <span>Main menu</span></button>
      <div className="sanctuary-title"><small>YOUR HOME ABOVE THE CLOUDS</small><h1>Jade Sanctuary</h1></div>
      <div className="sanctuary-wallet" aria-label={`${coins} game coins`}><span>◈</span> {coins}<small>coins</small></div>
      <button className="sanctuary-sound" aria-label={muted ? "Enable room music" : "Mute room music"} aria-pressed={!muted} onClick={() => { const value = !muted; setMuted(value); sound.current?.setMuted(value); }}>{muted ? "♪ Off" : "♪ On"}</button>
    </header>
    <div className="sanctuary-workspace">
      <section className="sanctuary-view" aria-label="Interactive sanctuary">
        <div className="sanctuary-canvas" ref={host} />
        {roomWordNotice&&<div className={lesson.wordNotice} role="status" lang="en"><span>{roomWordNotice.text}</span></div>}
        {(decorPreview || previewTheme) && <div className="room-preview-badge" role="status">Preview only · not saved</div>}
        {!loading && !error && <>
          <div className="sanctuary-location"><span><UiText text={"☯"}/></span><div><strong>{previewId ? "Trying it on" : "Make yourself at home"}</strong><small>{previewId ? "Preview only · your saved outfit is safe" : "Tap your hero or explore the room"}</small></div></div>
          <div className="sanctuary-view-tools">
          <div className="sanctuary-hero-label" data-preview={previewId}><small>{previewId ? "PREVIEW" : "YOUR HERO"}</small><strong>{avatar.name}</strong>{previewId && <button onClick={() => setEquipmentPreview({})}>End preview</button>}</div>
          <div className="sanctuary-camera" aria-label="Camera controls">
            <button aria-label={closeUp ? "Full view" : "Look closer"} aria-pressed={closeUp} onClick={() => setCloseUp(value => !value)}><svg className="room-camera-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5M7 10h6"/>{!closeUp&&<path d="M10 7v6"/>}</svg><span>{closeUp ? "Full view" : "Look closer"}</span></button>
            <button aria-label="Reset view" onClick={() => setCloseUp(false)}><svg className="room-camera-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg><span>Reset view</span></button>
          </div>
          <button className="sanctuary-backpack" onClick={() => open("hero")} aria-label="Open backpack"><UiText text={"🎒"}/> <span>Backpack</span></button>
          {friend&&!panelOpen&&!closeUp&&<button type="button" className={lesson.invite} onClick={startQuest}>Help {friend.name}</button>}
          </div>
        </>}
        {(loading || error) && <div className="sanctuary-loading" role={error ? "alert" : "status"}><span className="sanctuary-seal"><UiText text={"☯"}/></span><h2>{error ? "Your sanctuary could not open" : "Opening your sanctuary…"}</h2>{!error&&<strong aria-live="off">{loadPercent}%</strong>}<p>{error ? "Please try again, or return to the main menu." : "Preparing your hero, clothes, and room."}</p>{error && <button onClick={() => { setError(false); setLoadPercent(20); setLoading(true); setAttempt(value => value + 1); }}>Try again</button>}</div>}
      </section>
      {panelOpen && <aside className="sanctuary-panel" aria-label={heading} aria-busy={pending} inert={pending}>
        <header><div><small>{zone === "shop" ? "THE TRAVELLER’S CHEST" : "JADE SANCTUARY"}</small><h2>{heading}</h2></div><button ref={closeButton} aria-label="Close panel" onClick={() => open("overview")}>×</button></header>
        <p className="sanctuary-panel-hint">{zone === "hero" ? "Wear your favourites. Changes save automatically." : ZONES.find(item => item.id === zone)?.hint}</p>
        {zone === "shop" && <div className="sanctuary-filters" aria-label="Shop departments">{(["gear", "rooms", "furniture", "toys"] as const).map(value => <button key={value} aria-pressed={shopSection === value} className={shopSection === value ? "active" : ""} onClick={() => { if (shopSection !== value && panelScroll.current) panelScroll.current.scrollTop = 0; setShopSection(value); setDecorPreview(null); setPreviewTheme(null); setEquipmentPreview({}); controller.current?.focus("shop"); }}>{({gear:"Clothes & gear",rooms:"Rooms",furniture:"Furniture",toys:"Floor toys"})[value]}</button>)}</div>}
        {showGear && ["shop", "hero", "accessories"].includes(zone) && <div className="sanctuary-filters" aria-label="Equipment category">{(["all", ...(zone !== "accessories" ? ["outfits"] : []), "head", ...(zone !== "accessories" ? ["hand"] : [])] as ("all" | "outfits" | RoomAccessorySlot)[]).map(value => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{value === "all" ? "All" : value === "outfits" ? "Outfits" : slotNames[value]}</button>)}</div>}
        <div className="sanctuary-panel-scroll" ref={panelScroll}>
          {(zone === "furniture" || (zone === "shop" && shopSection === "rooms")) && <section className="storybook-background-shop" aria-label="Room backgrounds"><h3>Empty rooms · decorate them your way</h3>{ROOM_BACKGROUNDS.map((item,index) => {
            const owned = room.unlockedThemeIds.includes(item.id), active = room.theme === item.id && owned;
            const id='room:'+item.id,show=showThumbnail(id,index,2);
            return <article key={item.id} className="storybook-background-card" data-room-art={show?undefined:id}>{show?<CatalogueArt image={item.image} name={item.name} index={index} roomCover />:<span className="sanctuary-room-art-wait" aria-hidden="true" />}<h3>{item.name}</h3><small>{active ? "IN USE" : owned ? "OWNED" : `${item.cost} COINS`}</small><div className="sanctuary-item-actions"><button aria-pressed={previewTheme === item.id} onClick={() => setPreviewTheme(current => current === item.id ? null : item.id)}>{previewTheme === item.id ? "End preview" : "Preview"}</button><button className="primary" disabled={active || (!owned && coins < item.cost)} onClick={() => { setPreviewTheme(null); void commit(()=>owned?onChange(switchRoomTheme(room, item.id)):onBuyBackground(item),'Room saved',!owned); }}>{active ? "Using" : owned ? "Use room" : `Buy · ${item.cost} ◈`}</button></div></article>;
          })}</section>}
          {outfitItems.map((item,index) => {
            const owned = room.unlockedAvatarIds.includes(item.id), wearing = owned && room.avatarId === item.id;
            const id='gear:'+item.id,show=showThumbnail(id,index);
            return <article className={`sanctuary-item ${wearing ? "sanctuary-item--equipped" : ""}`} key={item.id} data-room-art={show?undefined:id}>
              {show?<ItemArt id={item.id} image={item.image} index={index}/>:<span className="sanctuary-decoration-wait" aria-hidden="true" />}<div><small>OUTFIT SET {wearing ? "· EQUIPPED" : owned ? "· OWNED" : ""}</small><h3>{item.name}</h3><p>{item.description}</p>
              <div className="sanctuary-item-actions"><button aria-pressed={isPreviewed(item.id)} onClick={() => doPreview(item.id)}>{isPreviewed(item.id) ? "Undo preview" : "Preview"}</button><button className="primary" disabled={wearing || (!owned && coins < item.cost)} onClick={() => { setEquipmentPreview(current => clearEquipmentPreview(current, item.id)); void commit(()=>owned?onChange({ ...room, avatarId:item.id }):onBuyAvatar(item),owned?'Clothes on!':`${item.name} added to your backpack`,!owned); }}>{wearing ? "Wearing" : owned ? "Wear" : `Buy · ${item.cost} ◈`}</button></div></div>
            </article>;
          })}
          {["wardrobe", "weapons", "accessories", "hero", "shop"].includes(zone) && gearItems.map((item,offset) => {
            const owned = room.unlockedAccessoryIds.includes(item.id), wearing = safe.gear[item.slot] === item.id;
            const id='gear:'+item.id,index=outfitItems.length+offset,show=showThumbnail(id,index);
            return <article className={`sanctuary-item ${wearing ? "sanctuary-item--equipped" : ""}`} key={item.id} data-room-art={show?undefined:id}>
              {show?<ItemArt id={item.id} image={item.image} index={index}/>:<span className="sanctuary-decoration-wait" aria-hidden="true" />}<div><small>{slotNames[item.slot]} {wearing ? "· EQUIPPED" : owned ? "· OWNED" : ""}</small><h3>{item.name}</h3><p>{item.description}</p>{item.slot==="shoes" && <small>Mix with any outfit. Your clothes stay the same.</small>}
              <div className="sanctuary-item-actions"><button aria-pressed={isPreviewed(item.id)} onClick={() => doPreview(item.id)}>{isPreviewed(item.id) ? "Undo preview" : "Preview"}</button><button className="primary" disabled={!owned && coins < item.cost} onClick={() => { setEquipmentPreview(current => clearEquipmentPreview(current, item.id)); void commit(()=>owned?onChange({ ...room, accessories: { ...room.accessories, [item.slot]: wearing ? null : item.id } }):onBuyAccessory(item),owned?(wearing?'Item put away':'Ready to use!'):`${item.name} added to your backpack`,!owned); }}>{owned ? wearing ? "Remove" : "Wear" : `Buy · ${item.cost} ◈`}</button></div></div>
            </article>;
          })}
          {["wardrobe", "weapons", "accessories", "hero"].includes(zone) && <div className="sanctuary-empty">{!outfitItems.length && !gearItems.length && <p>No owned items in this group yet.</p>}<button onClick={() => open("shop")}>Explore the shop →</button>{zone === "hero" && <button onClick={() => { setEquipmentPreview({}); void commit(()=>onChange({ ...room, accessories: { ...EMPTY_ACCESSORIES } }),'Accessories put away'); }}>Put away accessories</button>}</div>}
          {zone === "shop" && <p className="sanctuary-footnote">Game coins only. Owned items never cost coins again.</p>}
          {zone === "friends" && <>
            <p className="sanctuary-footnote">Only friends already in your collection can visit.</p>
            <button className="sanctuary-wide" onClick={() => {void commit(()=>onChange({ ...room, companionId: null }),'Companion choice saved');}}>Quiet room · no visitor</button>
            {companions.map((item,index) => {
              const id='friend:'+item.id,show=showThumbnail(id,index,2);
              return <button key={item.id} data-room-art={show?undefined:id} aria-pressed={friend?.id === item.id} className={`sanctuary-friend ${friend?.id === item.id ? "active" : ""}`} onClick={() => { void commit(()=>onChange({ ...room, companionId: item.id }),'Companion choice saved'); }}>{show?<CatalogueArt image={item.image} name="" index={index}/>:<span className="sanctuary-friend-art-wait" aria-hidden="true" />}<span>{item.name}<small>{friend?.id === item.id ? "Selected" : "In your collection"}</small></span></button>;
            })}
            {!companions.length && <p>Rescue a friend to grow your collection.</p>}
          </>}
          {(zone === "furniture" || (zone === "shop" && ["furniture", "toys"].includes(shopSection))) && <DecorationCollection displayTheme={previewTheme ?? room.theme} previewingRoom={Boolean(previewTheme && previewTheme !== room.theme)} room={room} coins={coins} onChange={next=>commit(()=>onChange(next))} onBuyDecoration={(item,slot)=>commit(()=>onBuyDecoration(item,slot))} kind={zone === "furniture" ? "all" : shopSection === "toys" ? "toy" : "furniture"} slot={decorationSlot} onSlot={setDecorationSlot} preview={decorPreview} onPreview={setDecorPreview} onNotice={tell} onListen={hearItem}/>}
        </div>
      </aside>}
    </div>
    <footer className="sanctuary-dock"><p>A living storybook <span>·</span> Tap your hero to dress up</p><nav aria-label="Room areas">{ZONES.map(item => <button key={item.id} disabled={loading || error || pending} className={zone === item.id ? "active" : ""} aria-pressed={zone === item.id} onClick={() => open(item.id)}><span><UiText text={item.icon}/></span>{item.name}</button>)}</nav></footer>
    {(notice||pending) && <div className="sanctuary-toast" role="status">{pending?'Saving…':notice}</div>}
    {visitorQuest&&friend&&<RoomListening friend={friend.name} questions={visitorQuest} play={playVoice} stop={stopVoice} onPractice={onVocabulary} onClose={()=>setVisitorQuest(null)}/>}
  </main>;
}
