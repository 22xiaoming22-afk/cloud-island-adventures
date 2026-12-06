"use client";


import {UiText} from "@/modules/UI/GameIcon";
import {EstimatedLoadPercent} from "@/modules/UI/AdventureLoading";
import dynamic from "next/dynamic";
import type { SharedRoomProps } from "./catalog";

// Keep the app shell's existing catalog imports and purchase handlers intact.
export { ROOM_AVATARS, ROOM_ACCESSORIES, ROOM_DECORATIONS, ROOM_BACKGROUNDS } from "./catalog";
export type { RoomAvatar, RoomAccessory, RoomAccessorySlot, RoomDecoration, RoomCompanion } from "./catalog";

const Room25D = dynamic(() => import("./Room25D"), {
  ssr: false,
  loading: () => <main className="sanctuary-loading"><span className="sanctuary-seal"><UiText text={"☯"}/></span><h1>Opening your sanctuary…</h1><EstimatedLoadPercent limit={20}/></main>,
});

export function SharedRoom(props: SharedRoomProps) { return <Room25D {...props} />; }
