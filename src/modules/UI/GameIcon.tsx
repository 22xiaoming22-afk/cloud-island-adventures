import {gameIconURL,splitGameIcons} from './gameIcons';

export function GameIcon({name,label,className=''}:{name:string;label?:string;className?:string}){
 return <span className={`game-art-icon ${className}`} data-ui-icon={name} style={{backgroundImage:`url("${gameIconURL(name)}")`}} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}/>;
}
/** Render owned art in presentation text without changing authored prompts or recorded speech. */
export function UiText({text}:{text:string|number|null|undefined}){
 return <>{splitGameIcons(String(text??'')).map((part,index)=>part.icon?<GameIcon key={index} name={part.icon}/>:part.text)}</>;
}
