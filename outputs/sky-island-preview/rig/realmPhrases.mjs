import {REALMS,realmSpeak} from './realmState.mjs';
import {caveSight} from '../cave/caveEngine.mjs';
// The first phrase in each authored row is the answer. Display positions rotate.
const authored={
 'mist-trail':[
 ['flowers','The blue flowers mark our trail. We see them on the left. Which way should we go?','Follow the flowers to the left.','Take the path on the right.','Turn back to the gate.','Look for the side with blue flowers.'],
 ['tracks','There are small paw prints in the mud. What can they tell us?','Which way the pup went.','How deep the river is.','What color the flowers are.','Think about what paws leave behind.'],
 ['slow','Cloud Pup is limping. How should we walk?','Take small, slow steps.','Race up the hill.','Make the pup jump.','A sore paw needs a gentle pace.'],
 ['close','Fog hides the far end of the trail. What can we say so nobody gets lost?','Stay close to me.','Go on without me.','Take a different path.','Friends can see each other when they stay near.'],
 ['under','A pup is hiding below a fallen branch. Where should we look?','Under the branch.','On top of the branch.','Above the tallest tree.','Below means lower than the branch.'],
 ['pause','Cloud Pup is out of breath. There is a quiet spot by the tree. What should we say?','Let’s rest here.','Run one more lap.','Bark as loudly as you can.','Give the pup time to catch its breath.'],
 ['listen','The path splits. We hear a little bark on the right. What is our next clue?','Listen on the right.','Search the silent left path first.','Cover both ears.','Follow the sound of the bark.'],
 ['wait','You reach the old tree first. Your friend is still coming. What does “wait for me” mean?','Stay there until I arrive.','Walk ahead without me.','Hide so I cannot find you.','Your friend wants to catch up.'],
 ['mud','The paw prints are in soft mud. How can we keep the clue safe?','Walk beside the prints.','Step on every print.','Brush the prints away.','Leave the marks as you found them.'],
 ['safe','We reach the safe grove together. What can we tell the worried pup?','You are safe here.','We lost you again.','We still cannot find the grove.','Think about where you just arrived.']
 ],
 'waterfall-garden':[
 ['fill','Our jug is empty. We need water for the garden. What comes first?','Fill the jug.','Empty the jug.','Put the jug away.','The jug needs something to carry.'],
 ['shallow','One pool is deep. Another barely covers your toes. Which is the shallow pool?','The one that covers just your toes.','The one over your head.','Both are equally deep.','Shallow water is not very deep.'],
 ['upright','The jug is full. How can we carry it without spilling?','Keep it upright.','Turn it upside down.','Shake it as we walk.','Keep the open end at the top.'],
 ['roots','The soil around the roots is dry. Where should we pour the water?','Onto the soil.','Onto the empty path.','Back into the stream.','Roots take in water below the plant.'],
 ['gentle','Tiny flowers bend under a strong splash. How should we water them?','Pour a little at a time.','Dump all the water at once.','Throw the jug into the bed.','A gentle stream will not flatten them.'],
 ['behind','The garden is on the other side of the falling water. Where is it?','Behind the waterfall.','In front of the waterfall.','On top of the waterfall.','The falling water is between us and the garden.'],
 ['share','Two pots are dry. There is enough water for both. What should we do?','Give some to each pot.','Give it all to the first pot.','Leave both pots dry.','Both plants need a drink.'],
 ['full','The water reaches the top of the jug. What should we do now?','Stop filling it.','Keep adding water.','Make the water overflow.','There is no room for more.'],
 ['carry','The full jug is too heavy for one friend. What can you offer?','Let’s carry it together.','Carry it all by yourself.','Drop it on the flowers.','Two friends can share the weight.'],
 ['empty','The last drop falls onto the soil. What is true now?','The jug is empty.','The jug is still full.','The soil got no water.','Think about what is left inside the jug.']
 ],
 'sky-seals':[
 ['first','The tablet shows sun, moon, star. No stones are lit. Where do we begin?','Touch the sun first.','Start with the moon.','Press the star first.','Read the pictures from left to right.'],
 ['next','The sun is lit. The order is sun, moon, star. What comes next?','Touch the moon.','Press the sun again.','Skip straight to the star.','Look at the middle picture.'],
 ['last','The sun and moon are glowing. Which stone finishes the pattern?','Touch the star last.','Start over with the sun.','Turn off the moon.','The star comes after the moon.'],
 ['between','On the tablet, the moon sits between the sun and the star. Where is the moon?','In the middle.','At the very end.','Before both pictures.','One picture is on each side of it.'],
 ['read','We forgot the order. What should we do before touching another stone?','Check the tablet again.','Press every stone at once.','Close our eyes and guess.','The pictures hold the clue.'],
 ['before','The clue says “Touch the sun before the moon.” Which pair follows the clue?','Sun, then moon.','Moon, then sun.','Moon, then moon.','Before means it happens earlier.'],
 ['shape','One stone shows a crescent like a curved banana. The clue asks for the moon. Which stone fits?','The curved stone.','The stone with star points.','The round sun with rays.','A crescent is a curved moon shape.'],
 ['once','The sun stone is already glowing. The clue says to touch each stone once. What does that mean?','Do not press the sun again.','Press the sun twice more.','Press only the sun each time.','Once means one time.'],
 ['together','Your friend cannot see the tablet. How can you help with the order?','Tell them the steps in order.','Cover the pictures.','Say the last step is first.','Help your friend follow the same pattern.'],
 ['return','All three stones glow. The gift is at the entrance. Where should we go?','Back to the entrance.','Farther from the entrance.','Back to touch the sun again.','Go back to the place where you came in.']
 ]
};
export const REALM_PHRASES=Object.fromEntries(Object.entries(authored).map(([realm,rows])=>[realm,rows.map(([key,prompt,right,b,c,clue],i)=>{const choices=[right,b,c];const turn=i%3;return {id:realm+'-'+key,prompt,choices:choices.slice(turn).concat(choices.slice(0,turn)),answer:(3-turn)%3,clue};})]));
export function besideRealmFriend(id,run){const r=REALMS.find(v=>v.id===id),p=r?.goals[0];return !!p&&run?.hp>0&&Math.hypot(run.hero.x-p.x,run.hero.y-p.y)<=1.6&&caveSight(run.hero,p,run.layout);}
export function realmPhrase(state,id){const deck=REALM_PHRASES[id],entry=state.realmPhraseBook?.[id];return deck&&entry?deck[(entry.start+entry.count*3)%deck.length]:null;}
export function beginRealmPhrase(state,id,run,seed){
 if(!besideRealmFriend(id,run))return false;
 state.realmPhraseBook??={};state.realmPhraseBook[id]??={start:Math.abs(Math.trunc(seed))%REALM_PHRASES[id].length,count:0};return true;
}
export function answerRealmPhrase(state,id,run,question,choice){
 const q=realmPhrase(state,id);if(!besideRealmFriend(id,run)||!q||q.id!==question||!Number.isInteger(choice)||choice<0||choice>=q.choices.length)return 'invalid_command';
 if(q.answer!==choice)return 'wrong_answer';
 const entry=state.realmPhraseBook[id];entry.count++;if(entry.count>=2&&state.realmProgress?.runs?.[id]?.phase==='talk')realmSpeak(state,id);
 return null;
}
