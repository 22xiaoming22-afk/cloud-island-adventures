"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { EXTRA_FLOOR_SPOTS, canUseFloorSpot } from "./floorSpots";
import { ROOM_DECORATIONS, placeDecoration, type SharedRoomProps, type RoomDecoration } from "./catalog";
import { furnitureImage, furnitureThumbnail } from "./furnitureLayout";
import {thumbnailLoading,useShelfArt} from "./useShelfArt";

type Props = Pick<SharedRoomProps, "room" | "coins" | "onChange" | "onBuyDecoration"> & {
  kind: "all" | "furniture" | "toy";
  previewingRoom?: boolean;
  displayTheme?: string;
  slot: number;
  onSlot: (slot: number) => void;
  preview: string | null;
  onPreview: (id: string | null) => void;
  onNotice: (text: string, purchase?: boolean) => void;
  onListen: (item: RoomDecoration) => void;
};

function DecorationArt({source, name, index}: {source: string; name: string; index: number}) {
  const thumb = furnitureThumbnail(source);
  const [failed, setFailed] = useState<string | null>(null);
  const useThumb = thumb !== null && failed !== thumb;
  return <Image src={useThumb ? thumb : source} alt={name} width={86} height={86}
    unoptimized={useThumb} {...thumbnailLoading(index)}
    onError={useThumb ? () => setFailed(thumb) : undefined} />;
}

export function DecorationCollection({room, coins, onChange, onBuyDecoration, kind, slot: previewSlot, onSlot, preview, onPreview, onNotice, onListen, previewingRoom, displayTheme}: Props) {
  const [selectedSpot, setSelectedSpot] = useState(-1);
  const shelf = useRef<HTMLElement>(null);
  const showThumbnail=useShelfArt(shelf,kind,"data-furniture-art");
  const items = ROOM_DECORATIONS.filter(item => kind === "all" || (item.kind ?? "furniture") === kind);
  const firstOpen = Array.from({length: 10}, (_, i) => room.decorations[i] ?? "none").indexOf("none");
  const placedItems = room.decorations.map(id => ROOM_DECORATIONS.find(other => other.id === id));
  return <section ref={shelf} aria-label="Furniture and floor toys">
    <p className="sanctuary-footnote">Tap a picture to listen. Tap an easy word again to hear a short line.</p>
    <div className="sanctuary-filters" aria-label="Choose a floor spot">
      <button aria-pressed={selectedSpot === -1} onClick={() => {setSelectedSpot(-1); onPreview(null);}}>Auto arrange</button>
      {EXTRA_FLOOR_SPOTS.map(spot => {
        const placedItem = ROOM_DECORATIONS.find(item => item.id === room.decorations[spot.index]);
        return <button key={spot.index} aria-pressed={selectedSpot === spot.index} onClick={() => {setSelectedSpot(spot.index); onSlot(spot.index); onPreview(null);}}>{spot.name} · {placedItem?.name ?? "Empty"}</button>;
      })}
    </div>
    {previewingRoom && <p className="sanctuary-footnote">Room preview only. Use this room before placing items.</p>}
    {preview && <button className="sanctuary-wide" onClick={() => onPreview(null)}>End room preview</button>}
    {items.map((item,index) => {
      const existingSlot = room.decorations.indexOf(item.id);
      const autoSlot = existingSlot >= 0 && existingSlot < 10 ? existingSlot : firstOpen;
      const chooseReplacement = selectedSpot < 0 && autoSlot < 0;
      const slot = selectedSpot >= 0 ? selectedSpot : chooseReplacement && preview === item.id ? previewSlot : autoSlot;
      const displaced = placedItems[slot]?.id !== item.id ? placedItems[slot] : undefined;
      const fits = slot < 10 || canUseFloorSpot(item.id);
      const owned = room.unlockedDecorationIds.includes(item.id);
      const placed = existingSlot >= 0;
      const atTarget = placed && existingSlot === slot;
      const showArt = showThumbnail(item.id,index);
      return <article key={item.id} className={`sanctuary-item ${placed ? "sanctuary-item--equipped" : ""}`} data-furniture-art={showArt ? undefined : item.id}>
        <button type="button" className="sanctuary-art-listen" aria-label={`Hear ${item.name}`} onClick={()=>onListen(item)}>
          {showArt&&<DecorationArt source={furnitureImage(displayTheme ?? room.theme, item.id)} name="" index={index} />}
          <span aria-hidden="true">🔊</span>
        </button>
        <div><small>{placed ? "PLACED HERE" : owned ? "OWNED" : `${item.cost} COINS`}</small><h3>{item.name}</h3>
          <div className="sanctuary-item-actions">
            {chooseReplacement && <label className="room-replace-picker">Replace which item?{" "}
              <select aria-label={`Choose what to replace with ${item.name}`} value={slot} onChange={event => {
                const index = Number(event.target.value);
                if (index >= 0) onSlot(index);
                onPreview(index >= 0 ? item.id : null);
              }}>
                <option value={-1}>Choose furniture…</option>
                {placedItems.map((old, index) => {
                  if (index >= 10 && !canUseFloorSpot(item.id)) return null;
                  if (old?.id === item.id) return null;
                  return old && <option value={index} key={index}>{old.name}</option>;
                })}
              </select>
            </label>}
            {!chooseReplacement && <button disabled={!fits || slot < 0} aria-pressed={preview === item.id} onClick={() => { onSlot(slot); onPreview(preview === item.id ? null : item.id); }}>{preview === item.id ? "End preview" : "Preview"}</button>}
            {placed && <button disabled={previewingRoom} onClick={async () => { const next = placeDecoration(room, "none", room.decorations.indexOf(item.id)); if (next && await onChange(next)!==false) { onPreview(null); onNotice("Put away · still yours"); } }}>Put away</button>}
            <button className="primary" disabled={previewingRoom || atTarget || !fits || slot < 0 || (!owned && coins < item.cost)} onClick={async () => {
              if (owned) {
                const next = placeDecoration(room, item.id, slot);
                if (!next || await onChange(next) === false) return;
                onNotice(displaced ? `${displaced.name} put away · still yours` : "Room saved");
              } else {
                if (await onBuyDecoration(item, slot) === false) return;
                onNotice(displaced ? `${item.name} is yours! ${displaced.name} put away.` : `${item.name} is yours!`, true);
              }
              onPreview(null);
            }}>{!fits ? "Use auto arrange" : atTarget ? "Placed" : chooseReplacement || displaced ? owned ? "Replace" : `Buy & replace · ${item.cost} ◈` : owned ? placed ? "Move here" : "Place here" : `Buy · ${item.cost} ◈`}</button>
          </div>
        </div>
      </article>;
    })}
  </section>;
}
