"use client";

import { useEffect, useRef, useState } from "react";
import { CULTIVATION_QUESTS } from "@/modules/Cultivation/cultivationContent";
import { withRoomMotion } from "@/modules/Adventure/roomCompanionMotion";
import { createCompanion } from "@/modules/Room/companionMotion";

const friends = [...new Map(CULTIVATION_QUESTS.map(q => [q.beastName,
  withRoomMotion({ id: q.beastName, name: q.beastName, image: q.beastImage, world: "Immortal" }),
])).values()];

// Isolated art review: uses the actual room renderer, never reads/writes saves.
export default function CompanionMotionLab() {
  const [name, setName] = useState("Moss Raccoon");
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => {
    const host = stage.current;
    const friend = friends.find(f => f.name === name);
    if (!host || !friend) return;
    const pet = createCompanion(friend, () => {}, () => { host.dataset.error = "asset-load-failed"; });
    delete host.dataset.error;
    host.append(pet.button);
    let last = performance.now(), raf = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function tick(now: number) {
      pet.update((now - last) / 1000, !pausedRef.current, reduced.matches);
      last = now;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); pet.dispose(); };
  }, [name]);
  return <main style={{ padding: 20, width: "100%", minWidth: 0, maxWidth: "100vw", boxSizing: "border-box", background: "#f8f5e9", color: "#214f42" }}>
    <h1>Spirit motion preview</h1>
    <p>Art preview only. No progress is changed.</p>
    <label>Spirit friend <select value={name} onChange={e => setName(e.target.value)}>
      {friends.map(f => <option key={f.id}>{f.name}</option>)}
    </select></label>
    <button onClick={() => setPaused(p => !p)}>{paused ? "Play" : "Pause"}</button>
    <div ref={stage} data-testid="motion-stage" style={{ position: "relative", overflow: "hidden", width: "100%", height: "70vh", minHeight: 320,
      background: "#eee8d6 url('/assets/room/backgrounds/jade-empty-v5.png') center / cover" }} />
  </main>;
}
