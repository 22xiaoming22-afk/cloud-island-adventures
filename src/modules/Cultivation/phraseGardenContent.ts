export const PHRASE_GARDEN_ART='/assets/cultivation/phrase-garden/apple-story-v1.png';
export const PHRASE_GARDEN_LINES=['An apple.','Pick up the apple.','Here you go.','Thank you!'] as const;
export type GardenPhase='welcome'|'watching'|'find'|'holding'|'offering'|'received';
export type GardenEvent='watch'|'watched'|'pick'|'offer'|'receive'|'again';
/** Physical play is not a speaking assessment and never grants mission credit. */
export function gardenTransition(phase:GardenPhase,event:GardenEvent):GardenPhase{
 if(event==='again')return 'welcome';
 if(event==='watch'&&phase==='welcome')return 'watching';
 if(event==='watched'&&phase==='watching')return 'find';
 if(event==='pick'&&phase==='find')return 'holding';
 if(event==='offer'&&phase==='holding')return 'offering';
 if(event==='receive'&&phase==='offering')return 'received';
 return phase;
}
export const gardenFrame=(phase:GardenPhase)=>phase==='holding'?1:phase==='offering'?2:phase==='received'?3:0;
