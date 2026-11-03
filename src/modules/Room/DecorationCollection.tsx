"use client";

import Image from "next/image";
import { useState } from "react";
import { EXTRA_FLOOR_SPOTS, canUseFloorSpot } from "./floorSpots";
import { ROOM_DECORATIONS, placeDecoration, type SharedRoomProps } from "./catalog";
import { furnitureImage } from "./furnitureLayout";

type Props = Pick<SharedRoomProps, "room" | "coins" | "onChange" | "onBuyDecoration"> & {
  kind: "all" | "furniture" | "toy";
  previewingRoom?: boolean;
  displayTheme?: string;
  slot: number;
  onSlot: (slot: number) => void;
  preview: string | null;
  onPreview: (id: string | null) => void;
  onNotice: (text: string, purchase?: boolean) => void;
};

export function DecorationCollection({room, coins, onChange, onBuyDecoration, kind, onSlot, preview, onPreview, onNotice, previewingRoom, displayTheme}: Props) {
  const [selectedSpot, setSelectedSpot] = useState(-1);
  const items = ROOM_DECORATIONS.filter(item => kind === "all" || (item.kind ?? "furniture") === kind);
  return <section aria-label="Furniture and floor toys">
    <p className="sanctuary-footnote">Choose a spot. Keep up to four floor decorations out together.</p>
    <div className="sanctuary-filters" aria-label="Choose a floor spot">
      <button aria-pressed={selectedSpot === -1} onClick={() => {setSelectedSpot(-1); onPreview(null);}}>Usual spot</button>
      {EXTRA_FLOOR_SPOTS.map(spot => {
        const placedItem = ROOM_DECORATIONS.find(item => item.id === room.decorations[spot.index]);
        return <button key={spot.index} aria-pressed={selectedSpot === spot.index} onClick={() => {setSelectedSpot(spot.index); onSlot(spot.index); onPreview(null);}}>{spot.name} · {placedItem?.name ?? "Empty"}</button>;
      })}
    </div>
    {previewingRoom && <p className="sanctuary-footnote">Room preview only. Use this room before placing items.</p>}
    {preview && <button className="sanctuary-wide" onClick={() => onPreview(null)}>End room preview</button>}
    {items.map(item => {
      const existingSlot = room.decorations.indexOf(item.id);
      const slot = selectedSpot >= 10 ? selectedSpot : existingSlot >= 0 && existingSlot < 10 ? existingSlot : Array.from({length: 10}, (_, i) => room.decorations[i] ?? "none").findIndex(id => id === "none");
      const occupied = slot >= 0 && Boolean(room.decorations[slot] && room.decorations[slot] !== "none" && room.decorations[slot] !== item.id);
      const fits = slot < 10 || canUseFloorSpot(item.id);
      const owned = room.unlockedDecorationIds.includes(item.id);
      const placed = room.decorations.includes(item.id);
      const atTarget = placed && existingSlot === slot;
      const elsewhere = room.decorations.includes(item.id);
      return <article key={item.id} className={`sanctuary-item ${placed ? "sanctuary-item--equipped" : ""}`}>
        <Image src={furnitureImage(displayTheme ?? room.theme, item.id)} alt={item.name} width={86} height={86} />
        <div><small>{placed ? "PLACED HERE" : owned ? "OWNED" : `${item.cost} COINS`}</small><h3>{item.name}</h3>
          <div className="sanctuary-item-actions">
            <button disabled={!fits || occupied || slot < 0} aria-pressed={preview === item.id} onClick={() => { onSlot(slot); onPreview(preview === item.id ? null : item.id); }}>{preview === item.id ? "End preview" : "Preview"}</button>
            {placed && <button disabled={previewingRoom} onClick={async () => { const next = placeDecoration(room, "none", room.decorations.indexOf(item.id)); if (next && await onChange(next)!==false) { onPreview(null); onNotice("Put away · still yours"); } }}>Put away</button>}
            <button className="primary" disabled={previewingRoom || atTarget || occupied || !fits || slot < 0 || (!owned && coins < item.cost)} onClick={async () => {
              onPreview(null);
              if (owned) {
                const next = placeDecoration(room, item.id, slot);
                if (next && await onChange(next)!==false) onNotice("Room saved");
              } else if(await onBuyDecoration(item, slot)!==false) onNotice(`${item.name} is yours!`, true);
            }}>{!fits ? "Use usual spot" : occupied ? "Spot full · put item away" : atTarget ? "Placed" : slot < 0 ? "Room full · put one away" : owned ? elsewhere ? "Move here" : "Place here" : `Buy · ${item.cost} ◈`}</button>
          </div>
        </div>
      </article>;
    })}
  </section>;
}
