/*! BrowserQuest, by Little Workshop. Adapted from client/js/transition.js:
 * https://github.com/mozilla/BrowserQuest/blob/master/client/js/transition.js
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. https://mozilla.org/MPL/2.0/
 * Modified ES module source: /island/rig/browserQuestTransition.mjs
 */
// Keep fractional world coordinates: BrowserQuest rounded display pixels, not tiles.
export function transition(currentTime,startTime,duration,startValue,endValue){
 if(duration<=0)return endValue;
 const elapsed=Math.max(0,Math.min(duration,currentTime-startTime));
 return startValue+(endValue-startValue)*(elapsed/duration);
}
