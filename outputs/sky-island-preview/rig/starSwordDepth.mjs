// Front/back are separate paintings, never a mirrored profile or a retargeted
// side strike. Angle zero points up the screen; PI points down the screen.
// [foot origin x, sole y, left fist x/y, head anchor x/y] in each 384x512 cell.
const profiles = {
 'cloud-robes:boy': {
  image: '/assets/room/avatars/star-sword-cloud-robes-boy-depth-v1.webp', density: 553,
  front: [[203,487,252,260,198,106],[202,487,288,87,198,105],[203,487,252,261,194,117],[203,487,254,286,197,106]],
  back: [[199,483,95,306,201,109],[197,483,101,82,202,108],[197,480,87,142,196,121],[199,483,99,314,198,108]],
 },
 'cloud-robes:girl': {
  image: '/assets/room/avatars/star-sword-cloud-robes-girl-depth-v1.webp', density: 560, backDensity: 575,
  front: [[203,480,257,257,201,107],[186,480,274,85,189,107],[160,480,202,272,150,117],[182,480,234,298,183,108]],
  back: [[204,482,115,216,205,116],[193,482,116,66,194,116],[193,483,94,126,198,127],[184,482,98,315,185,117]],
 },
 'water-armor:boy': {
  image: '/assets/room/avatars/star-sword-water-armor-boy-depth-v1.webp', density: 542,
  front: [[195,472,246,259,192,103],[164,472,254,94,160,103],[164,472,209,270,161,105],[163,472,210,283,161,104]],
  back: [[195,475,94,299,193,107],[164,475,77,75,166,107],[171,473,67,114,169,124],[163,475,66,308,161,107]],
 },
 'water-armor:girl': {
  image: '/assets/room/avatars/star-sword-water-armor-girl-depth-v1.webp', density: 552, backDensity: 569,
  front: [[218,472,267,269,211,108],[196,472,283,78,197,107],[183,472,220,274,182,114],[175,472,229,294,171,109]],
  back: [[214,478,121,223,215,116],[190,478,100,64,191,116],[187,475,88,115,189,127],[174,478,77,284,176,117]],
 },
};

export function starSwordDepthProfile(outfit, gender) {
 return profiles[`${outfit}:${gender}`];
}

// Match the finger silhouettes at guard, lift, contact, and recovery.
const frontFistMasks = [
 [0,0,19,18,-.4],
 [0,0,18,20,-.24],
 [1,1,22,20,0],
 [0,1,20,18,-.32],
];
export function paintDepthSwordFingers(ctx,paintBody,facing,frame,gripX,gripY){
 const [x,y,rx,ry,angle]=facing==='front'?frontFistMasks[frame]:[-1,0,17,18,0];
 ctx.save();
 ctx.beginPath();
 ctx.ellipse(gripX+x,gripY+y,rx,ry,angle,0,Math.PI*2);
 ctx.clip();
 paintBody();
 ctx.restore();
}

// Keep the front follow-through pointed down until the renderer returns to
// its idle pose. The rear lift and recovery stay outside the head silhouette.
const frontArc = [.64, .46, 0, Math.PI - .38];
const backArc = [-.46, -.62, 0, -.68];
export function starSwordDepthAngle(facing, frame, bodyOriginX, gripX, gripToTip, laneLimit=.4) {
 if (frame !== 2) return (facing === 'front' ? frontArc : backArc)[frame];
 // Line up the painted contact pose with the centre of the attack lane, not
 // with the side the (unchanged) left shoulder occupies on the screen.
 const offset = Math.asin(Math.max(-laneLimit, Math.min(laneLimit, (bodyOriginX - gripX) / gripToTip)));
 return facing === 'front' ? Math.PI - offset : offset;
}
