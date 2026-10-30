"use client";

import { useEffect, useRef, useState } from "react";
import { startPalaceMotion } from "./palaceMotionRenderer";
import styles from "./PalaceMotion.module.css";

/** Decorative only: no save data, voice sessions, or gameplay side effects. */
export function PalaceMotion() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(true);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(preference.matches);
      playingRef.current = !preference.matches;
    };
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    playingRef.current = !paused && !reducedMotion;
  }, [paused, reducedMotion]);

  useEffect(() => {
    if (!canvasRef.current) return;
    return startPalaceMotion(canvasRef.current, () => playingRef.current);
  }, []);

  return <>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    {!reducedMotion && <button className={styles.toggle} type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
      {paused ? "Play scenery" : "Pause scenery"}
    </button>}
  </>;
}
