/** Explicit authored turn bindings, never guessed from a keyword in a question. */
export type LessonMotion='pour-cup'|'stop-pour'|'show-cup'|'show-jug'|'water-soil'|'water-soil-jug'|'water-grow'|'bridge-wood'|'bridge-repair'|'bridge-check'|'bridge-wait';
export type LessonDemonstration={id:LessonMotion;description:string;seconds:number;background:string};
const bench='/assets/cultivation/speaking-scenes/garden-workbench-v1.png';
const bridge='/assets/cultivation/speaking-scenes/bridge-gap-v1.png';
export const LESSON_DEMONSTRATIONS:Record<LessonMotion,LessonDemonstration>={
 'pour-cup':{id:'pour-cup',description:'Clean water pours from a jug into a cup, then pouring stops.',seconds:5.4,background:bench},
 'stop-pour':{id:'stop-pour',description:'The cup fills. The jug returns upright before the water spills.',seconds:5.4,background:bench},
 'show-cup':{id:'show-cup',description:'A cup beside the clean drinking-water jug can hold a small drink.',seconds:4,background:bench},
 'show-jug':{id:'show-jug',description:'The jug of clean drinking water is the source of a drink.',seconds:4,background:bench},
 'water-soil':{id:'water-soil',description:'Water pours slowly onto the soil near the flowers, not on the path.',seconds:6.4,background:bench},
 'water-soil-jug':{id:'water-soil-jug',description:'Water from the little jug pours onto the soil near the dry flowers.',seconds:6.4,background:bench},
 'water-grow':{id:'water-grow',description:'Dry flowers receive water near their roots and gradually stand upright.',seconds:6.4,background:bench},
 'bridge-wood':{id:'bridge-wood',description:'Three wooden boards are ready beside the broken wooden bridge.',seconds:4,background:bridge},
 'bridge-repair':{id:'bridge-repair',description:'New wooden boards settle across the broken part of the bridge.',seconds:5.8,background:bridge},
 'bridge-check':{id:'bridge-check',description:'The new boards cover the gap. Check each board before crossing.',seconds:5.8,background:bridge},
 'bridge-wait':{id:'bridge-wait',description:'The open gap in the broken bridge is unsafe. Wait until it is repaired.',seconds:4,background:bridge},
};
export const LESSON_TURN_BINDINGS:Record<string,LessonMotion>={
 'help-water-g1-2':'show-jug',
 'help-water-g2-1':'show-jug','help-water-g2-2':'show-cup','help-water-g2-3':'pour-cup',
 'help-garden-g1-1':'water-grow','help-garden-g1-3':'water-soil',
 'help-garden-g2-2':'water-soil','help-garden-g3-1':'water-grow','help-garden-g3-2':'water-soil',
 'help-waterfall-garden-g1-1':'water-grow','help-waterfall-garden-g1-3':'water-soil-jug',
 'help-bridge-g1-1':'bridge-repair','help-bridge-g1-2':'bridge-wood','help-bridge-g1-3':'bridge-wait',
 'help-bridge-g2-1':'bridge-wood','help-bridge-g2-2':'bridge-repair','help-bridge-g2-3':'bridge-check',
 'help-bridge-g3-1':'bridge-wait',
 'cultivation-cloud-fox-offer':'pour-cup',
 'cultivation-g1-dew-hedgehog-turn-2':'water-soil','cultivation-g1-dew-hedgehog-turn-3':'water-grow',
 'cultivation-g1-everyday-plant-turn-2':'water-soil',
 'cultivation-g1-everyday-drink-turn-1':'pour-cup','cultivation-g1-everyday-drink-turn-2':'stop-pour',
};
// Introductory prompts have their own written visual goals; later combined
// level-10 prompts deliberately do not inherit a one-action demonstration.
const starterBindings:Record<string,LessonMotion>={
 'help-water-g1-1':'show-jug',
 'help-garden-g1-1':'water-grow','help-waterfall-garden-g1-1':'water-grow',
 'help-bridge-g1-1':'bridge-wood',
 'cultivation-cloud-fox-ask':'show-jug',
};
export function lessonDemonstration(turnId:string):LessonDemonstration|undefined{
 const starter=turnId.match(/^(.*)-level-([12])$/);
 const id=starter?starterBindings[starter[1]]:LESSON_TURN_BINDINGS[turnId.replace(/-level-3$/,'')];
 return id?LESSON_DEMONSTRATIONS[id]:undefined;
}
export const LESSON_PROP_ATLAS='/assets/cultivation/speaking-scenes/help-props-v1.png';
export const LESSON_PROP_RECTS={jug:[40,15,445,485],cup:[560,200,400,300],can:[995,85,540,410],dry:[0,525,510,480],bloom:[515,510,450,480],board:[970,734,555,92]} as const;
