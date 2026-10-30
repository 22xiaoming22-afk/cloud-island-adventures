
import {UiText} from "@/modules/UI/GameIcon";
import bindings from './pictureBindings.generated.json';
import {MISSION_PICTURES,type PictureObject} from './missionPictureContent';
import {PictureObjectArt} from '@/modules/Speaking/PictureObjectArt';
import {StoryArtwork} from './MissionStoryArtwork';
import {missionStoryArt,missionStoryAfterArt} from './missionStoryArt';
import styles from './MissionPictureClue.module.css';
const bank=bindings as Record<string,{scene:string;levels:number[]}>;

export function missionPictureFor(turnId:string){const record=Object.hasOwn(bank,turnId)?bank[turnId]:undefined;return record&&Object.hasOwn(MISSION_PICTURES,record.scene)?{record,picture:MISSION_PICTURES[record.scene]}:null;}
function Objects({object,diagram,index}:{object:PictureObject;diagram?:string;index:number}){
 const count=object.kind==='clock'||diagram==='signal'?1:Math.max(1,Math.min(10,object.count||1));
 const special=diagram==='plants-light'&&index===1;
 if(diagram==='map-pieces')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><rect x="10" y="12" width="100" height="96" rx="8" fill="#efe0b5" stroke="#999b75" strokeWidth="2"/><path d={index===0?'M60 15q-37 29-5 48t-6 41':'M29 15q38 31 15 49t18 40'} fill="none" stroke="#8cb4b8" strokeWidth="10"/>{index===0?<><path d="M65 46h33v38H65Z" fill="#8ca78b"/><path d="m58 46 24-20 23 20Z" fill="#ba9e6e"/></>:<><path d="M18 42h83v18H18Z" fill="#c0a16c"/><path d="M25 35v32m64-32v32" stroke="#8d8b66" strokeWidth="4"/></>}</svg>;
 if(diagram==='pot-base'&&object.kind==='pot')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d={index===0?'M21 20h78L71 105H49Z':'M33 28h54l23 77H10Z'} fill="#9fb699" stroke="#6f8c74" strokeWidth="2"/><ellipse cx="60" cy={index===0?20:28} rx={index===0?39:27} ry="9" fill="#e6d9b7"/><path d={index===0?'M49 106h22':'M10 106h100'} stroke="#8e9976" strokeWidth="5"/></svg>;
 if(diagram==='boot-pair')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}>{index===0?<><path d="M10 98h100m-87 1v15m76-15v15" stroke="#a98c63" strokeWidth="6"/><g transform="translate(20 7) scale(.68)"><PictureObjectArt kind="boot" color={object.color}/></g></>:<><path d="M17 62h89m-77 0V15h63v47m-69 0v51m76-51v51" fill="none" stroke="#a98c63" strokeWidth="6"/><g transform="translate(31 58) scale(.43)"><PictureObjectArt kind="boot" color={object.color}/></g></>}</svg>;
 if(diagram==='clean-cup')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d={index===0?'M35 41h48l-5 54H40Z':'M20 28h78l-8 69H29Z'} fill="#cbd9bd" stroke="#7f9475" strokeWidth="2"/><ellipse cx={index===0?59:59} cy={index===0?41:28} rx={index===0?24:39} ry={index===0?7:11} fill={index===0?'#f6f4dc':'#9f8261'} stroke="#7f9475" strokeWidth="2"/>{index===1&&<path d="m35 29 7-6 12 8 11-7 15 5" fill="none" stroke="#ccb08b" strokeWidth="4"/>}</svg>;
 if(diagram==='seed-shapes')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}>{[34,61,88].map((x,i)=>index===0?<circle key={x} cx={x} cy={60+i%2*16} r="12" fill="#ba9b65" stroke="#7a805c" strokeWidth="2"/>:<ellipse key={x} cx={x} cy={60+i%2*16} rx="6" ry="24" transform={`rotate(25 ${x} ${60+i%2*16})`} fill="#d7c695" stroke="#8f946c" strokeWidth="2"/>)}</svg>;
 if(diagram==='shadows')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d={index===0?'M65 87 5 112h59l15-25Z':'M50 87l62 25H56L40 87Z'} fill="#879989"/><path d="M46 28h30v67H46Z" fill="#c4b899" stroke="#7e896d" strokeWidth="2"/><path d="m40 30 21-19 21 19Z" fill="#82a28a"/><path d="M56 72V52h11v20" fill="#617967"/></svg>;
 if(diagram==='bridge-choice')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d="M7 99q20-12 40 0t40 0t30 0" fill="none" stroke="#a2c1bd" strokeWidth="8"/><path d={index===0?'M10 63h100v28H10Z':'M15 69h90v12H15Z'} fill="#c3a06b" stroke="#7b8062" strokeWidth="2"/>{index===0?<path d="M12 48h96m-90 0v44m85-44v44" stroke="#8ca17c" strokeWidth="5"/>:<path d="m63 65-9 10 11 8-11 5" fill="none" stroke="#855b49" strokeWidth="4"/>}</svg>;
 if(diagram==='share'&&object.kind==='bread')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}>{index===0?<><rect x="13" y="35" width="94" height="56" rx="25" fill="#c79b5f" stroke="#8d805b" strokeWidth="2"/><path d="m40 42-6 23m28-23-6 23m28-23-6 23" stroke="#e7cc93" strokeWidth="5"/></>:<><path d="M13 37h40v55H13q-24-28 0-55Zm54 0h40q24 27 0 55H67Z" fill="#d0ae72" stroke="#8d805b" strokeWidth="2"/><path d="M49 42v45m22-45v45" stroke="#f1dcae" strokeWidth="6"/></>}</svg>;
 if(diagram==='ribbon-test'&&object.kind==='ribbon')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d={index===0?'M30 13h54v46L68 51 51 65 30 58Zm0 61 21 7 17-13 16 5v36H30Z':'M30 13h54v96H30Z'} fill={index===0?'#e3d3aa':'#8aafa0'} stroke="#7d8d70" strokeWidth="2"/>{index===1&&<path d="M36 19v84m42-84v84m-41-72h42m-42 23h42m-42 23h42" stroke="#c8dbbc" strokeWidth="2" strokeDasharray="4 3"/>}</svg>;
 if(diagram==='ramp-choice'&&object.kind==='ramp')return <svg viewBox="0 0 120 120" role="img" aria-label={object.label}><path d={index===1?'M8 100 110 66v34Z':'M35 100 83 22v78Z'} fill="#d8c093" stroke="#78846b" strokeWidth="3"/><path d="M5 104h111" stroke="#9cab8c" strokeWidth="3"/></svg>;
 return <div className={styles.artGroup} data-many={count>3}>
  {Array.from({length:count},(_,n)=>diagram==='count'&&object.kind==='rope'?<svg key={n} viewBox="0 0 120 120" role="img" aria-label="One rope loop"><ellipse cx="60" cy="60" rx="36" ry="43" fill="none" stroke="#b99d70" strokeWidth="10"/></svg>:<PictureObjectArt key={n} kind={object.kind} color={object.color} hour={object.kind==='clock'?object.count:undefined} tilt={special}/>)}
  {diagram==='plants-light'&&<span className={special?styles.darkCloth:styles.sunlight} aria-label={special?'Opaque cloth blocks sunlight':'Sunlight reaches the plant'}><UiText text={special?'':'☀'}/></span>}
  {diagram==='hidden-boat'&&index===2&&<span className={styles.redTriangle} aria-label="Red triangle peeking behind the stone"/>}
  {diagram==='leaking-cup'&&index===0&&<span className={styles.leak} aria-label="Crack and leaking drops">╱<br/>●<br/>●</span>}
  {diagram==='signal'&&<span className={styles.flashMarks} aria-label={object.count+' flashes'}>{Array.from({length:object.count||1},(_,i)=><b key={i}>✦</b>)}</span>}
  {diagram==='seed-shapes'&&<span className={styles.shape} data-long={index===1} aria-label={index===0?'Round seeds':'Long seeds'}/>}
 </div>;
}
export function MissionPictureClue({turnId,sceneId,level=1}:{turnId?:string;sceneId?:string;level?:number}){
 const match=turnId?missionPictureFor(turnId):sceneId&&Object.hasOwn(MISSION_PICTURES,sceneId)?{record:{scene:sceneId,levels:[level]},picture:MISSION_PICTURES[sceneId]}:null;if(!match)return null;
 const {record,picture}=match;
 const storyArt=missionStoryArt({sceneId:record.scene,turnId,level});
 const storyAfter=missionStoryAfterArt({sceneId:record.scene,turnId});
 if(storyArt||storyAfter)return <div data-mission-picture={record.scene} data-diagram={storyArt?'story-scene':'story-after-help'}><StoryArtwork art={(storyArt||storyAfter)!}/></div>;
 const caveRoute=record.scene==='glow-grotto'&&Math.min(...record.levels)>=8;
 const objects=caveRoute?[{kind:'lantern',label:'Amber lamps — dry path',color:'#d3a449'},{kind:'water',label:'Blue passage — deep water',color:'#719db7'}]:picture.objects;
 const diagram=caveRoute?'cave-route':picture.diagram;
 const directional=diagram==='east-map'?'EAST →':diagram==='left-right'?'← LEFT                 RIGHT →':diagram==='map-up'?'↑ UP':null;
 return <figure className={styles.scene} data-mission-picture={record.scene} data-diagram={diagram||'objects'} aria-label="Pictures for this written scene">
  <div className={styles.top}><span>LOOK & LISTEN</span><span aria-hidden="true">✦</span></div>
  {directional&&<div className={styles.direction}>{directional}</div>}
  <div className={styles.objects} data-diagram={diagram||'objects'}>
   {objects.map((object,index)=><div className={styles.object} key={object.label+'-'+index}>
    {diagram==='order'&&<span className={styles.number}>{index+1}</span>}
    {diagram==='above-below'&&<span className={styles.relation}>{index===0?'ABOVE':'BELOW'}</span>}
    {diagram==='shadows'&&<span className={styles.relation}>{index===0?'← WEST':'EAST →'}</span>}
    {diagram==='weather-flags'&&index<2&&<span className={styles.relation}>{index===0?'EAST →':'← WEST'}</span>}
    <Objects object={object} diagram={diagram} index={index}/>
    {object.count&&object.kind!=='clock'&&<span className={styles.count}>{object.count}</span>}
    <span className={styles.label}>{object.label}</span>
   </div>)}
  </div>
  <figcaption>{caveRoute?'Dry ground and deep water are different routes.':diagram==='plants-light'?'Compare the light, not the amount of water.':diagram==='above-below'?'The red lantern is above the blue lantern.':diagram==='order'?'Follow the order shown here.':diagram==='signal'?'One flash: wait. Two flashes: cross.':diagram==='east-map'?'The herb garden is east of the red gate, beside the pond.':diagram==='drinking-water'?'Drinking water is in the jug. Stay out of the lake.':'These pictures belong to this story. Listen to the current question.'}</figcaption>
 </figure>;
}
