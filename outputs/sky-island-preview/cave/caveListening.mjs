import {encounters} from './phraseRescue.mjs';
export const rescueMode=speakingSelected=>speakingSelected===true?'speaking':'listening';
const practice={
 "glow-grotto": {
  "answer": "guide",
  "clue": "Look for a light.",
  "choices": [
   {
    "key": "guide",
    "label": "Lantern",
    "icon": "/assets/cultivation/lantern-map-v1/lantern.webp"
   },
   {
    "key": "stone",
    "label": "Stone",
    "icon": "/assets/cultivation/lantern-map-v1/stone.webp"
   }
  ],
  "scene": "My tail light is weak. I can't see.",
  "audio": "/assets/cultivation/speech-mini-v1/dbbb2d1d7c3814d202011822.wav"
 },
 "crystal-hollow": {
  "answer": "walk",
  "clue": "Look for the smooth path.",
  "choices": [
   {
    "key": "crystals",
    "label": "Sharp crystal path",
    "icon": "/assets/cultivation/cave-listening-v1/sharp-crystals.svg"
   },
   {
    "key": "walk",
    "label": "Smooth stone path",
    "icon": "/assets/cultivation/cave-listening-v1/smooth-stones.svg"
   }
  ],
  "scene": "My paw hurts. Which path is soft?",
  "audio": "/assets/cultivation/speech-mini-v1/a60d1d2069450f56e967a161.wav"
 },
 "moss-den": {
  "answer": "pour",
  "clue": "Listen for what makes the vine soft.",
  "choices": [
   {
    "key": "pour",
    "label": "Water",
    "icon": "/assets/cultivation/lantern-map-v1/water.webp"
   },
   {
    "key": "leaf",
    "label": "Leaf",
    "icon": "/assets/cultivation/lantern-map-v1/leaf.webp"
   }
  ],
  "scene": "A vine holds my tail. Water makes it soft.",
  "audio": "/assets/cultivation/speech-mini-v1/15e508fd1409c08bf89e80fb.wav"
 }
};
export function listeningQuestion(cave){
 if(!Object.hasOwn(practice,cave))return null;
 return {...encounters[cave],...practice[cave]};
}

