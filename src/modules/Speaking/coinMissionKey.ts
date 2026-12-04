import type {SpeakingLevel} from './speakingLevels';

export type CoinWorld='palace'|'cave'|'island'|'guided';
export function coinMissionKey(world:CoinWorld,scene:string,level:SpeakingLevel):string{
 return `${world}-${scene}-level-${level===2.5?'2a':level}`;
}
