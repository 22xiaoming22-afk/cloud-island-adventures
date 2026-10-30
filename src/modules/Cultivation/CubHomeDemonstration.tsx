'use client';
import Image from 'next/image';
import {useEffect,useState} from 'react';
import styles from './CubHomeDemonstration.module.css';
import {RegisteredSpiritSprite} from './RegisteredSpiritSprite';

/** A local picture demonstration, never a speaking receipt or rescue reward. */
export function CubHomeDemonstration({run,paused=false}:{run:number;paused?:boolean}){
 const [hidden,setHidden]=useState(false);
 useEffect(()=>{const update=()=>setHidden(document.hidden);document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 return <div className={styles.scene} data-paused={paused||hidden} role="img" aria-label="Moon Bunny leads Cloud Pup along the path to a safe home">
  <Image src="/assets/cultivation/speaking-scenes/home-path-v1.png" alt="" fill sizes="(max-width:700px) 90vw, 480px" unoptimized className={styles.background}/>
  <div className={styles.trail} aria-hidden="true">· · · · · →</div>
  <div key={`pup-${run}`} className={`${styles.traveller} ${styles.pup}`} data-run={run>0} aria-hidden="true"><RegisteredSpiritSprite url="/assets/cultivation/cloud-pup-motion-v1.png" run={run>0} paused={paused||hidden} cycle={.65}/></div>
  <div key={`bunny-${run}`} className={`${styles.traveller} ${styles.bunny}`} data-run={run>0} aria-hidden="true"><RegisteredSpiritSprite url="/assets/cultivation/moon-bunny-motion-v1.png" run={run>0} paused={paused||hidden} cycle={.8}/></div>
  <span className={styles.home} aria-hidden="true">⌂</span>
 </div>;
}
