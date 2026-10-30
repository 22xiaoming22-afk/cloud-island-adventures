// One short authored answer, followed by a visible island action.
// The scene provides every object or fact needed to answer.
import {EXTRA_SPEAKING_MOMENTS} from './speakingMomentBank';
import {SPEAKING_FRIENDS} from './speakingFriends';
export const BUDDY_REQUESTS=[
 {id:'care-snack',name:'A snack for my friend',opening:'I am hungry. That soft apple looks tasty.',action:'Share the soft apple.',thanks:'That apple was tasty. I feel ready to explore!',words:['hungry','apple','share','food'],prompts:[
  ['I am hungry. Can I have an apple?','agree to give or share the apple; accept yes, yes you can, here you go, have an apple, apple for you, and meaningful short phrases; reject no, silence, unrelated food or water, and repeating the question','Here you go.'],
  ['I am hungry. Will you share your apple with me?','agree to share or give some apple; accept yes, yes I will, you can have some, here you go, and short meaningful offers without exact hint; reject no, silence, unrelated answers, and repeating the question','You can have some of my apple.'],
  ['I am hungry, but this apple is too big for me. How can we share it?','give small pieces or split the apple to share; accept a short sensible plan','We can share small pieces.']
 ]},
 {id:'care-rest',name:'A little rest',opening:'I am tired. There is a quiet patch of grass beside us.',action:'Rest together for a moment.',thanks:'That little rest helped. Let us explore again!',words:['tired','rest','grass','quiet'],prompts:[
  ['I am tired. There is quiet grass beside us. Invite me to rest.','invite friend to rest or sit on quiet grass; accept rest here, let us rest, or short invitation','Let us rest here.'],
  ['I am tired. Should we keep running or rest on the quiet grass?','choose resting rather than more running; accept rest alone','Rest on the grass.'],
  ['I am tired after our long walk. Why would a quiet rest help?','explain resting helps recover energy or feel less tired; accept one simple meaningful reason','You can feel less tired.']
 ]},
 {id:'care-house',name:'A little home for my friend',opening:'I need a dry place to sleep. A little house with walls and a roof would help.',action:'Build a little house, then meet your friend at its door.',thanks:'My little home is ready. Thank you for helping me!',words:['home','house','roof','wall','sleep','dry'],prompts:[
  ['I need a dry place to sleep. Offer to make a little house for me.','offer to build or give friend a house or home; accept let us build, house for you, or meaningful short offer','Let us build you a house.'],
  ['I need a dry place to sleep. A little house needs walls and a roof. What can we build?','suggest a house or home with a roof; accept house or build you a home','We can build a little house.'],
  ['Rain can reach my sleeping spot. How would a house with walls and a roof help?','explain roof or house keeps rain out and sleeping spot dry; accept one short reason','The roof keeps you dry.']
 ]},
 {id:'moment-map',name:'Turn the Map',opening:'My map is upside down. The blue arrow should point up.',action:'Turn the map over.',thanks:'The blue arrow points up. Now I can read my map!',words:['map','turn','arrow','up'],prompts:[
  ['My map is upside down. Can you help me turn it?','agree to help turn the map; accept yes, turn it, I can help, and meaningful short offers; reject refusal or unrelated answers','I can turn it.'],
  ['My map is upside down. The blue arrow should point up. What should we do?','turn or flip the map so the arrow points up; accept turn it around or flip it','Turn the map around.'],
  ['The blue arrow should point up, but my map is upside down. Why should we turn it?','explain turning makes map right way up or readable; accept a short sensible reason','Then we can read the map.']
 ]},
 {id:'moment-mittens',name:'Warm Hands',opening:'My hands are cold. I have one mitten. The other mitten is in my bag.',action:'Take the mitten from the bag.',thanks:'Two mittens! Both hands feel warm now.',words:['hands','cold','mitten','bag','warm'],prompts:[
  ['My other mitten is in my bag. Where is it?','identify the bag as the location; accept bag, in the bag, or your bag; reject unrelated places','In your bag.'],
  ['My hands are cold. The other mitten is in my bag. How can you help?','get or give the other mitten from the bag so friend can wear it; accept get your mitten','I can get your mitten.'],
  ['One hand has no mitten. The other mitten is in my bag. What can we do to keep both hands warm?','get the other mitten and put it on the uncovered hand; accept a short sensible plan','Get it and put it on your other hand.']
 ]},
 {id:'moment-parcel',name:'Blue Door',opening:'This small box is for Moon Bunny. Moon Bunny lives at the blue door.',action:'Send the box to the blue door.',thanks:'The box is on its way to Moon Bunny at the blue door!',words:['box','blue','door','send'],prompts:[
  ['This box is for Moon Bunny, who lives at the blue door. Where should it go?','identify blue door as delivery place; accept blue door or to Moon Bunny at blue door','To the blue door.'],
  ['This box is for Moon Bunny, who lives at the blue door. Tell me where to send it.','send or take box to blue door or Moon Bunny; accept short directions','Send it to the blue door.'],
  ['The box is for Moon Bunny. The label says Moon Bunny lives at the blue door. How can we deliver it to the right place?','use the label and take box to blue door; accept a simple grounded plan','Read the label and find the blue door.']
 ]},
 {id:'moment-scarf',name:'Free the Scarf',opening:'My scarf is caught on a twig. Pulling hard could tear it. We can lift it gently.',action:'Lift the scarf gently.',thanks:'My scarf is free, with no tear. Thank you!',words:['scarf','twig','lift','gently'],prompts:[
  ['My scarf is caught. Should we pull hard or lift it gently?','choose lifting gently, not pulling hard; accept gently or lift it','Lift it gently.'],
  ['Pulling hard could tear my scarf. Tell me how to free it.','lift or remove scarf gently from twig; accept slowly or carefully lift it','Lift it off the twig gently.'],
  ['Pulling hard could tear my scarf. Why is lifting it gently a better plan?','explain avoiding a tear or keeping scarf safe; accept short meaningful reason','So the scarf does not tear.']
 ]},
 {id:'moment-boots',name:'Clean Boots',opening:'My boots are muddy. A mat is by the door. We want to keep the floor clean.',action:'Wipe the boots on the mat.',thanks:'Clean boots! The mud stayed outside.',words:['boots','mud','mat','clean'],prompts:[
  ['My boots are muddy. There is a mat by the door. Where can I wipe my boots?','identify mat as place to wipe; accept mat or on the mat','On the mat.'],
  ['My boots are muddy. Tell me what to do on the mat before I go inside.','wipe or clean boots on mat before entering','Wipe your boots on the mat.'],
  ['My boots are muddy, and a mat is by the door. Why should I use the mat before going inside?','explain keeping mud out or floor clean; accept one short reason','It keeps the floor clean.']
 ]},
 {id:'moment-paint',name:'Yellow Sun',opening:'Let us paint a yellow sun. Yellow paint is in the small pot. Blue paint is in the big pot.',action:'Paint the sun yellow.',thanks:'A bright yellow sun! That is the color we wanted.',words:['yellow','sun','paint','small','pot'],prompts:[
  ['We want a yellow sun. Should we use yellow paint or blue paint?','choose yellow paint; accept yellow alone','Yellow paint.'],
  ['Yellow paint is in the small pot. Blue paint is in the big pot. Which pot do we need for a yellow sun?','choose small pot or yellow paint pot; reject big or blue pot','The small pot.'],
  ['We want a yellow sun. Yellow paint is in the small pot and blue paint is in the big pot. Tell me our plan.','use yellow paint from small pot to paint sun; accept a short plan containing correct color or pot','Use the small pot to paint a yellow sun.']
 ]},
 {id:'moment-flag',name:'Little Flag',opening:'Our flag fell down. There is a low hook on the pole. We can reach it from the ground.',action:'Hang the flag on the low hook.',thanks:'Our flag is up! We can see it again.',words:['flag','hook','low','hang'],prompts:[
  ['Our flag fell down. Can you help me hang it up?','agree to help hang flag; accept yes, I can help, or hang it up','Yes, I can help.'],
  ['There is a low hook on the pole. Where can we hang our flag?','identify low hook or hook on pole; accept on the hook','On the low hook.'],
  ['We can reach the low hook from the ground. How can we put our flag up safely?','hang flag on low hook while staying on ground; accept use low hook without climbing','Use the low hook without climbing.']
 ]},
 {id:'moment-cart',name:'Toy Cart',opening:'A stone blocks my toy cart. The path beside the stone is clear. We can go around it.',action:'Roll the cart around the stone.',thanks:'The cart rolled around the stone. We are on our way!',words:['cart','stone','clear','around'],prompts:[
  ['A stone blocks my cart. The side path is clear. Should we go around it?','agree to go around the stone; accept yes, around it, or use side path; reject crash or go over stone','Go around it.'],
  ['A stone blocks my toy cart. The path beside it is clear. Tell me where to roll the cart.','use clear side path or go around stone','Roll it around the stone.'],
  ['The stone blocks our cart, but the side path is clear. Why should we choose the side path?','explain avoiding stone or keeping cart moving safely; accept one short sensible reason','Then the cart will not hit the stone.']
 ]}
 ,...EXTRA_SPEAKING_MOMENTS] as const;
export const SPEAKING_MOMENT_IDS=BUDDY_REQUESTS.filter(r=>r.id.startsWith('moment-')).map(r=>r.id);
export function speakingMomentFriend(id:string){const index=EXTRA_SPEAKING_MOMENTS.findIndex(r=>r.id===id);return index<0?null:SPEAKING_FRIENDS[index%SPEAKING_FRIENDS.length];}
