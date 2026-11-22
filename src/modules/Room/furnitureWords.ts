export const furnitureAudio = {
  chair: "/assets/cultivation/story-trail-marin-v1/928e69dfbaefae9382274c2e.wav",
  table: "/assets/cultivation/speech-mini-v1/efbb09956e823bc8c33d5492.wav",
  bed: "/assets/cultivation/story-trail-marin-v1/306a7e2158c4a8f8e85398a6.wav",
  lamp: "/assets/cultivation/phrase-mini-v1/b87bb8d172c6d607f8fe1af9.wav",
} as const;

export type FurnitureWord = keyof typeof furnitureAudio;
const words:Record<string,FurnitureWord>={
 'bamboo-armchair':'chair','lotus-petal-chair':'chair','bamboo-rocking-chair':'chair',
 'tea-table':'table',lamp:'lamp','jade-bed':'bed','bamboo-bunk-bed':'bed','cloud-canopy-bed':'bed',
};
export function furnitureWord(id:string):FurnitureWord|undefined{return Object.hasOwn(words,id)?words[id]:undefined;}
