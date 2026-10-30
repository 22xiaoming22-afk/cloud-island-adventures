'use client';
import Image from 'next/image';
import {useState} from 'react';
import {missionStoryArt,missionStoryAfterArt,type MissionStoryArt,type StoryCharacter} from './missionStoryArt';
import {StaticStorySpirit} from './StaticStorySpirit';
import {staticStorySpiritSource} from './storySpiritSources';
import styles from './MissionStoryArtwork.module.css';

export function StoryArtwork({art,priority=false,caption=true}:{art:MissionStoryArt;priority?:boolean;caption?:boolean}){
 const [failed,setFailed]=useState(''),pet=art.characterOverlay,key=pet?pet.name+'|'+pet.image:'',unavailable=!!pet&&(!staticStorySpiritSource(pet)||failed===key);
 return <figure className={styles.artwork} data-mission-story-art={art.sceneId} data-story-state={art.presentation||'scene'} aria-label="What is happening in the story">
  <div className={styles.picture}>
   <Image className={styles.image} src={art.image} alt={art.alt} width={1280} height={1280} sizes="(max-width: 820px) 92vw, 520px" priority={priority}/>
   {pet&&!unavailable&&<StaticStorySpirit character={pet} className={styles.character} style={{left:pet.anchor.x*100+'%',bottom:(1-pet.anchor.y)*100+'%',width:pet.anchor.width*100+'%'}} onUnavailable={()=>setFailed(key)}/>}
  </div>
  {pet&&unavailable&&<div className={styles.fallback}><Image src={pet.image} alt={pet.name} width={120} height={120}/><span>{pet.name}</span></div>}
  {caption&&<figcaption className={styles.caption}>{art.caption}</figcaption>}
 </figure>;
}
export function MissionStoryArtwork({sceneId,turnId,character,level,priority=false,caption=true}:{sceneId?:string;turnId?:string;character?:StoryCharacter;level?:number;priority?:boolean;caption?:boolean}){
 const art=missionStoryArt({sceneId,turnId,character,level})||missionStoryAfterArt({sceneId,turnId,character,level});return art?<StoryArtwork art={art} priority={priority} caption={caption}/>:null;
}
