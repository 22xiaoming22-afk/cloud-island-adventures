"use client";

import { useEffect, useRef, useState } from "react";
import { createHeroSprite } from "@/modules/Room/heroSprite";
import { ROOM_AVATARS, ROOM_ACCESSORIES } from "@/modules/Room/catalog";
import { HAND_EQUIPMENT } from "@/modules/Room/handEquipment";
import { backEquipmentClass } from "@/modules/Room/backEquipment";

// Uses the live renderer without reading or writing player saves.
export default function HeroEquipmentLab() {
  const [outfit, setOutfit] = useState("cloud-robes");
  const [weapon, setWeapon] = useState("wooden-spirit-sword");
  const [walking, setWalking] = useState(true);
  const [direction, setDirection] = useState(-1);
  const [head, setHead] = useState("");
  const [back, setBack] = useState("");
  const [shoes, setShoes] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const selection = useRef({ outfit, weapon, walking, direction, head, shoes });
  useEffect(() => { selection.current = { outfit, weapon, walking, direction, head, shoes }; }, [outfit, weapon, walking, direction, head, shoes]);
  useEffect(() => {
    const hero = createHeroSprite();
    let disposed = false, raf = 0;
    hero.canvas.style.cssText = "position:relative;z-index:2;display:block;width:100%;height:100%;object-fit:contain;transform:none";
    host.current?.append(hero.canvas);
    void hero.ready.then(() => {
      if (disposed) return;
      function tick(now: number) {
        const current = selection.current;
        hero.draw(now, current.walking, current.direction, { head: current.head || null, hand: current.weapon || null, back: null, aura: null, shoes: current.shoes || null }, current.outfit);
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    }).catch(() => { if (host.current) host.current.dataset.error = "asset-load-failed"; });
    return () => { disposed = true; cancelAnimationFrame(raf); hero.canvas.remove(); };
  }, []);
  return <main style={{ padding: 20, background: "#f8f5e9", color: "#214f42", minHeight: "100vh" }}>
    <h1>Equipment fitting preview</h1><p>No progress is changed.</p>
    <label>Outfit <select value={outfit} onChange={e => setOutfit(e.target.value)}>{ROOM_AVATARS.map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <label>Headwear <select value={head} onChange={e => setHead(e.target.value)}><option value="">Original hat / no headwear</option>{ROOM_ACCESSORIES.filter(a => a.slot === "head").map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <label>Weapon <select value={weapon} onChange={e => setWeapon(e.target.value)}><option value="">None</option>{HAND_EQUIPMENT.map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <button onClick={() => setWalking(v => !v)}>{walking ? "Stand" : "Walk"}</button>
    <label>Cape <select value={back} onChange={e => setBack(e.target.value)}><option value="">None</option>{ROOM_ACCESSORIES.filter(a => a.slot === "back").map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <button onClick={() => setDirection(v => -v)}>Turn around</button>
    <label>Shoes <select value={shoes} onChange={e => setShoes(e.target.value)}><option value="">Outfit shoes</option>{ROOM_ACCESSORIES.filter(a => a.slot === "shoes").map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <div style={{ position: "relative", marginTop: 16, width: "min(100%, 50vh)", aspectRatio: "2 / 3", background: "url('/assets/room/backgrounds/jade-empty-v5.png') center/cover" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {back && <img className={`storybook-gear storybook-gear--back ${backEquipmentClass(back)}`} src={ROOM_ACCESSORIES.find(a => a.id === back)?.image} alt="Back accessory preview" />}
      <div ref={host} style={{position:"absolute",inset:0,zIndex:2}} />
    </div>
  </main>;
}
