// Walking cel registrations are [centre x, planted sole y, left hand x/y,
// head anchor x/y]. The swinging foot is not the ground anchor.
const back = {
 'cloud-robes:boy': {
  image: '/assets/room/avatars/star-sword-cloud-robes-boy-rear-walk-v1.webp', density: 645,
  frames: [[315,562,215,370,315,124],[315,567,213,363,315,124],[315,563,208,370,315,124],[315,576,213,347,315,124]],
 },
 'cloud-robes:girl': {
  image: '/assets/room/avatars/star-sword-cloud-robes-girl-rear-walk-v1.webp', density: 671,
  frames: [[323,557,225,357,324,129],[323,569,222,355,324,129],[323,560,219,349,323,129],[322,577,206,333,323,129]],
 },
 'water-armor:boy': {
  image: '/assets/room/avatars/star-sword-water-armor-boy-rear-walk-v1.webp', density: 631,
  frames: [[315,550,209,377,314,123],[314,563,212,357,314,123],[315,550,216,366,314,123],[314,561,212,353,314,124]],
 },
 'water-armor:girl': {
  image: '/assets/room/avatars/star-sword-water-armor-girl-rear-walk-v1.webp', density: 678,
  frames: [[316,567,208,375,315,125],[317,574,208,373,315,125],[315,553,211,371,315,126],[315,575,206,350,315,126]],
 },
};
const armorSide = {
 boy: {
  left: {
   image: '/assets/room/avatars/star-sword-water-armor-boy-side-walk-v1.webp', density: 528, angle: .44,
   frames: [[209,458,246,302,214,110],[180,456,205,294,181,109],[161,458,205,306,163,121],[164,456,183,302,167,110]],
  },
  right: {
   image: '/assets/room/avatars/star-sword-water-armor-boy-side-walk-v1.webp', density: 528, angle: -.44,
   frames: [[198,455,177,306,201,109],[190,453,157,298,184,109],[186,454,106,296,184,126],[174,453,134,302,170,109]],
  },
 },
 girl: {
  left: {
   image: '/assets/room/avatars/star-sword-water-armor-girl-side-walk-v1.webp', density: 568, angle: -.36,
   frames: [[214,489,130,298,215,111],[177,490,97,267,182,110],[169,488,90,295,173,113],[168,489,88,281,171,111]],
  },
  right: {
   image: '/assets/room/avatars/star-sword-water-armor-girl-side-walk-v1.webp', density: 568, angle: -.44,
   frames: [[194,485,158,318,184,111],[177,488,165,308,172,110],[179,486,163,310,163,111],[174,486,172,311,171,109]],
  },
 },
};

export function starSwordWalkProfile(outfit, gender, direction) {
 if (direction === 'back') return back[`${outfit}:${gender}`];
 if (outfit === 'water-armor' && (direction === 'left' || direction === 'right')) return armorSide[gender]?.[direction];
}

export function starSwordWalkCel(direction, frame) {
 return direction === 'back' ? [627*(frame%2),627*Math.floor(frame/2),627,627] :
  [384*frame,direction === 'left' ? 0 : 512,384,512];
}

// The supplied walk clock comes from distance travelled, not wall clock. The
// more deliberate foot cadence applies only when playing these authored cels.
export function starSwordWalkFrame(walk) {
 return Math.floor(Math.max(0, Number.isFinite(walk) ? walk : 0) * .68) % 4;
}
