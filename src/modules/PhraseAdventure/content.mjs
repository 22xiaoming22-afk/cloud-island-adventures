// Authored phrases in one rescue scene. These are not isolated word cards.
export const PHRASE_MANIFEST='/assets/cultivation/speech-mini-v1/manifest.json';
const darkArt={image:'/assets/cultivation/mission-scenes/batch-v1/glow-grotto-v1.webp',alt:'Glowtail stands in a dark cave beside a lantern.'};
const litArt={image:'/assets/cultivation/mission-scenes/turn-v2/lantern-lit-exit.webp',alt:'Glowtail carries a bright lantern on the dry path toward the cave exit.'};
const safeArt={image:'/assets/cultivation/cave-glowtail-rescued-v1.png',alt:'Glowtail after reaching a safe place outside the dark path.',portrait:true};
const trailArt={image:'/assets/cultivation/explore-forest-v1.png',alt:'A forest trail on the way home.'};
const choice=(id,label)=>({id,label});
const question=(id,kind,prompt,choices,answer,clue,feedback)=>({id,kind,prompt,choices:choices.map((label,index)=>choice(String(index+1),label)),answer:String(answer),clue,feedback});
export const PHRASE_LESSONS=[{
 id:'glowtail-way-home',title:'A light for Glowtail',subtitle:'Help your friend find the way out.',intro:'Glowtail cannot see the cave path. A lantern is ready. Stay together and help your friend leave the cave.',
 phrases:[
  {id:'cave-dark',sentence:'The cave is dark.',meaning:'山洞裡很暗。',focus:'is dark',focusMeaning:'很暗',context:'Glowtail cannot see the path. Look at the cave before you help.',art:darkArt,questions:[
   question('cave-dark-listen','listen','Listen. What is the cave like?',['There is very little light.','It is full of sunshine.','It is too hot.'],1,'Dark means there is very little light. Listen once more.','Glowtail needs help to see the path.'),
   question('cave-dark-use','apply','There is very little light. Finish the sentence: The cave is ___.',['warm','dark','dry'],2,'Choose the word about light, not heat or water.','Now you can describe the problem.'),
  ]},
  {id:'cave-lantern',sentence:'Here is a lantern.',meaning:'這裡有一盞燈籠，給你用。',focus:'Here is',focusMeaning:'這裡有／給你',context:'You pick up the lantern. Glowtail needs its light.',art:darkArt,questions:[
   question('cave-lantern-listen','listen','Listen. What are you offering?',['A blanket to sleep under.','An apple to eat.','A lantern to help your friend see.'],3,'Listen for the thing that makes light.','You have something that can light the path.'),
   question('cave-lantern-use','apply','Glowtail cannot see. You have a lantern. What can you say to offer it?',['Here is a lantern.','The lantern is only for me.','Go without a light.'],1,'Offer the light to your friend.','Glowtail can use the lantern.'),
  ]},
  {id:'cave-follow',sentence:'Follow me.',meaning:'跟著我。',focus:'Follow me',focusMeaning:'跟著我',context:'The lantern lights the dry path. You know the way to the exit.',art:litArt,questions:[
   question('cave-follow-listen','listen','Listen. What should Glowtail do?',['Stay alone in the dark.','Walk behind you along the path.','Walk into deep water.'],2,'Following means going with the person who leads.','You can guide Glowtail toward the exit.'),
   question('cave-follow-use','apply','You know the way out. Invite Glowtail to come with you: ___ me.',['Leave','Push','Follow'],3,'Choose the action that brings your friend along.','Your friend comes along the lit path.'),
  ]},
  {id:'cave-close',sentence:'Stay close to me.',meaning:'待在我身邊，不要走遠。',focus:'Stay close',focusMeaning:'待近一點',context:'The cave is still dark away from the lantern. Keep your friend beside you.',art:litArt,questions:[
   question('cave-close-listen','listen','Listen. Where should Glowtail stay?',['Near you.','Far away from you.','Behind a closed door.'],1,'Close here means near, not shut.','Your friend stays near the light.'),
   question('cave-close-use','apply','You do not want Glowtail to get lost. Which plan helps?',['Walk far apart.','Stay close to me.','Wait alone without a light.'],2,'Choose the plan that keeps you together.','Staying together helps you avoid getting separated.'),
  ]},
  {id:'cave-slowly',sentence:'Walk slowly.',meaning:'慢慢走。',focus:'Walk slowly',focusMeaning:'慢慢走',context:'There are small stones on the dry path. Take your time as you walk together.',art:litArt,questions:[
   question('cave-slowly-listen','listen','Listen. How should you move?',['Run as fast as you can.','Jump without looking.','Walk at a gentle, slow pace.'],3,'Slowly means taking your time, not rushing.','You can watch where you put your feet.'),
   question('cave-slowly-use','apply','Small stones cover the path. Which advice helps you watch your steps?',['Walk slowly.','Run with your eyes closed.','Push your friend ahead.'],1,'Take your time so you can see each step.','You both move carefully toward the exit.'),
  ]},
  {id:'cave-safe',sentence:'It is safe.',meaning:'這裡很安全。',focus:'is safe',focusMeaning:'是安全的',context:'You reach the space outside the cave, away from the dark path and loose stones.',art:safeArt,questions:[
   question('cave-safe-listen','listen','Listen. What does the sentence tell you?',['There is danger here.','This place is away from danger.','We must go back into the dark.'],2,'Safe means away from danger.','Glowtail can stop and rest here.'),
   question('cave-safe-use','apply','You are outside, away from the dangerous path. Finish: It is ___.',['lost','dangerous','safe'],3,'Choose the word that says you are away from danger.','You helped Glowtail find the way out.'),
  ]},
  {id:"trail-left",sentence:"Take the left path.",meaning:"走左邊那條小路。",focus:"left path",focusMeaning:"左邊的小路",context:"Outside the cave, the trail splits in two. A blue arrow points left.",art:trailArt,questions:[
   question("trail-left-listen","listen","Which trail does the guide mean?",["The one on your right.","The one on your left.","The one behind you."],2,"Face the fork and look to your left.","Both friends turn the same way."),
   question("trail-left-use","apply","The bridge on the right is broken. Which direction takes you along the other trail?",["Turn left.","Go right.","Head back inside."],1,"There are only two branches ahead.","You take the open trail."),
  ]},
  {id:"trail-help",sentence:"Can you help me?",meaning:"你可以幫我嗎？",focus:"help me",focusMeaning:"幫我",context:"A fallen branch blocks the trail. Glowtail cannot move it alone.",art:trailArt,questions:[
   question("trail-help-listen","listen","What is Glowtail asking for?",["A place to rest.","A name for the trail.","Someone to lend a hand."],3,"One friend cannot move the branch alone.","Glowtail asks for a helping hand."),
   question("trail-help-use","apply","Your pack is caught on the branch. What could you ask your friend?",["Where is my cup?","Can you help me?","Are we there yet?"],2,"Ask for the help you need right now.","Your friend comes to help with the pack."),
  ]},
  {id:"trail-push",sentence:"We can push together.",meaning:"我們可以一起推。",focus:"push together",focusMeaning:"一起推",context:"You and Glowtail stand side by side at the branch.",art:trailArt,questions:[
   question("trail-push-listen","listen","What do the friends plan to do?",["Both press against the branch.","One waits while the other pulls.","Both look for a different trail."],1,"Think about what two pairs of hands can do.","Two friends share the work."),
   question("trail-push-use","apply","The branch barely moves when you push alone. What will help you use more force?",["Take turns watching.","Push at the same time.","Push from opposite ends."],2,"Work on the same side so your pushes add up.","The branch rolls off the trail."),
  ]},
  {id:"trail-thirst",sentence:"Are you thirsty?",meaning:"你口渴嗎？",focus:"Are you thirsty",focusMeaning:"你口渴嗎",context:"Moving the branch was hard work. Glowtail looks at your water flask.",art:trailArt,questions:[
   question("trail-thirst-listen","listen","What do you want to find out?",["Does your friend need a drink?","Does your friend need a coat?","Does your friend need directions?"],1,"Look at the water flask for a clue.","You check what your friend needs."),
   question("trail-thirst-use","apply","Which reply says that a drink would help?",["My paws are cold.","I know the way.","Yes, my mouth feels dry."],3,"Think about how your mouth feels after a long walk.","Now you know why your friend stopped."),
  ]},
  {id:"trail-water",sentence:"Here is water for you.",meaning:"這是給你的水。",focus:"for you",focusMeaning:"給你的",context:"You fill a small cup from your flask and hold it out to Glowtail.",art:trailArt,questions:[
   question("trail-water-listen","listen","Who is the drink for?",["The friend holding out the cup.","The friend being offered the cup.","Someone waiting back home."],2,"Who is about to receive the drink?","Glowtail takes the offered cup."),
   question("trail-water-use","apply","Both friends are thirsty. Which action matches your offer?",["Pass Glowtail a full cup.","Put the closed flask away.","Drink both cups yourself."],1,"Your words promise something to the other friend.","Glowtail gets a drink, too."),
  ]},
  {id:"trail-share",sentence:"We can share small pieces.",meaning:"我們可以分成小塊一起吃。",focus:"share small pieces",focusMeaning:"把小塊分著吃",context:"There is one peach in the pack and two hungry friends.",art:trailArt,questions:[
   question("trail-share-listen","listen","How will the friends eat the peach?",["Save all of it for later.","Give all of it to one friend.","Split it so each gets a bite."],3,"One peach can feed two friends if you divide it.","Both friends get to taste the peach."),
   question("trail-share-use","apply","You and Glowtail have four peach pieces. How can you share them equally?",["Keep three and give one.","You get two pieces, and Glowtail gets two.","Keep all four in the pack."],2,"Give each friend the same number.","Everyone has a fair share."),
  ]},
  {id:"trail-rest",sentence:"We can rest under the tree.",meaning:"我們可以在樹下休息。",focus:"under the tree",focusMeaning:"在樹下",context:"The afternoon sun is hot. There is a shady tree beside the trail.",art:trailArt,questions:[
   question("trail-rest-listen","listen","Where will the friends take a break?",["At the top of a tree.","Beside a sunny rock.","In the shade beneath the branches."],3,"Look for a spot with branches overhead.","The leaves keep the sun off your faces."),
   question("trail-rest-use","apply","Glowtail wants a break from walking. What could you do there?",["Sit down beside the trunk.","Race around the trunk.","Climb to the highest branch."],1,"Pick an action that lets tired paws rest.","Your friend has time to catch a breath."),
  ]},
  {id:"trail-home",sentence:"Let's head back together.",meaning:"我們一起回去吧。",focus:"head back",focusMeaning:"往回走",context:"After a rest you both see the lights of home down the trail.",art:trailArt,questions:[
   question("trail-home-listen","listen","What is the plan now?",["Return as a pair.","Stay under the tree all night.","Each take a different trail."],1,"Back tells you the direction, and together tells you who goes.","Neither friend has to walk home alone."),
   question("trail-home-use","apply","Glowtail is still tying a pack. How can you both leave together?",["Walk off without looking.","Send Glowtail a map from home.","Wait, then start side by side."],3,"Both friends need to be ready before leaving.","You set off when your friend is ready."),
  ]},
  {id:"trail-thanks",sentence:"Thank you for staying with me!",meaning:"謝謝你一直陪著我！",focus:"staying with me",focusMeaning:"留在我身邊陪我",context:"Outside the garden gate, Glowtail remembers the long walk you shared.",art:safeArt,questions:[
   question("trail-thanks-listen","listen","Why is Glowtail thanking you?",["You carried every bag.","You kept your friend company.","You made a new lantern."],2,"Think about who stayed beside Glowtail.","Your company mattered to your friend."),
   question("trail-thanks-use","apply","Which moment from the trip fits these thanks best?",["You named the two trails.","You counted four peach pieces.","You waited and walked home beside Glowtail."],3,"Look for the moment when your friend was not left alone.","You brought your friend home together."),
  ]},
 ],
}];
import trailLevels from './trailLevels.json' with {type:'json'};
import {storyLevels} from './storyTrail.mjs';
const questions=new Map(PHRASE_LESSONS.flatMap(lesson=>lesson.phrases.flatMap(phrase=>phrase.questions.map(row=>[row.id,row]))));
for(const level of trailLevels)for(const row of level.questions)questions.set(row.id,row);
for(const level of storyLevels)for(const row of level.questions)questions.set(row.id,row);
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:null;
export function normalizePhraseProgress(value){
 const raw=object(value),rows=object(raw?.questions),result={version:1,questions:{}};
 for(const [id,value] of Object.entries(rows??{})){
  if(!questions.has(id))continue;
  const row=object(value);if(!row)continue;
  const attempts=typeof row.attempts==='number'&&Number.isSafeInteger(row.attempts)&&row.attempts>=0?Math.min(1000,row.attempts):0,correct=row.correct===true;
  if(attempts||correct)result.questions[id]={attempts:Math.max(correct?1:0,attempts),correct};
 }
 return result;
}
export function recordPhraseAnswer(value,questionId,answerId){
 const progress=normalizePhraseProgress(value),row=questions.get(questionId);
 if(!row||!row.choices.some(option=>option.id===answerId))return progress;
 const previous=progress.questions[questionId]||{attempts:0,correct:false};
 return{version:1,questions:{...progress.questions,[questionId]:{attempts:Math.min(1000,previous.attempts+1),correct:previous.correct||answerId===row.answer}}};
}
export function mergePhraseProgress(a,b){
 const left=normalizePhraseProgress(a),right=normalizePhraseProgress(b),merged={version:1,questions:{...left.questions}};
 for(const [id,row]of Object.entries(right.questions)){
  const prior=merged.questions[id];merged.questions[id]={attempts:Math.max(prior?.attempts||0,row.attempts),correct:prior?.correct===true||row.correct};
 }
 return merged;
}
export function allPhraseProgress(value){const correct=Object.values(normalizePhraseProgress(value).questions).filter(row=>row.correct).length;return {correct,total:questions.size};}
export function phraseLessonProgress(value,lessonId=PHRASE_LESSONS[0].id){
 const progress=normalizePhraseProgress(value),lesson=PHRASE_LESSONS.find(row=>row.id===lessonId),ids=lesson?.phrases.flatMap(phrase=>phrase.questions.map(row=>row.id))||[];
 const correct=ids.filter(id=>progress.questions[id]?.correct).length;
 return{correct,total:ids.length,complete:ids.length>0&&correct===ids.length};
}
export function orderedPhraseChoices(row){const offset=[...row.id].reduce((total,char)=>total+char.charCodeAt(0),0)%row.choices.length;return [...row.choices.slice(offset),...row.choices.slice(0,offset)];}
