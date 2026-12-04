import {storyById} from '../PhraseAdventure/storyTrail.mjs';
import {recordPhraseAnswer} from '../PhraseAdventure/content.mjs';
import {redeemAdventure} from './adventureWallet';
import {awardCoins} from './coins';
import type {SaveData} from './storage';

export function saveStoryAnswer(save:SaveData,slot:string,id:string,answer:string,now=new Date()){
 const correct=recordPhraseAnswer(undefined,id,answer).questions[id]?.correct===true;
 const phraseAdventure=recordPhraseAnswer(save.phraseAdventure,id,answer);
 const next={...save,phraseAdventure};
 if(!correct||save.phraseAdventure?.questions[id]?.correct)return {save:next,correct};
 const chapter=storyById.get(id.slice(0,id.lastIndexOf('-')));
 if(!chapter||!chapter.questions.every(q=>phraseAdventure.questions[q.id]?.correct))return {save:next,correct};
 const receipt={id:'first:'+chapter.id,slot,date:now.toISOString().slice(0,10),amount:1};
 const reward=redeemAdventure([receipt],slot,save.adventureWallet,now);
 return {save:{...awardCoins(next,reward.coins),adventureWallet:reward.ledger},correct};
}
