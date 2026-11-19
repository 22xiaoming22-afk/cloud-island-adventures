import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldBlockPlayCallout} from '../outputs/sky-island-preview/rig/touchPilot.mjs';

const target=(surface,editable=false)=>({
 closest(selector){return (selector.includes('.stage')?surface:editable)?this:null;},
});

test('touch play suppresses browser callouts on map overlays; text entry and desktop menus survive',()=>{
 const surface=target(true);
 assert.equal(shouldBlockPlayCallout({target:surface,pointerType:'touch'},false),true);
 assert.equal(shouldBlockPlayCallout({target:surface},true),true);
 assert.equal(shouldBlockPlayCallout({target:{parentElement:surface}},true),true);
 assert.equal(shouldBlockPlayCallout({target:surface},false),false);
 assert.equal(shouldBlockPlayCallout({target:surface,pointerType:'mouse'},true),false);
 assert.equal(shouldBlockPlayCallout({target:target(true,true),pointerType:'touch'},true),false);
 assert.equal(shouldBlockPlayCallout({target:target(false),pointerType:'touch'},true),false);
});
