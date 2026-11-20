import assert from 'node:assert/strict';
import {test} from 'node:test';
import {heroDrawSize,islandViewportZoom} from '../outputs/sky-island-preview/rig/heroSize.mjs';

test('island scale keeps the narrow viewport threshold independent of the menu layout',()=>{
 assert.equal(heroDrawSize(islandViewportZoom(599)),198*.82);
 assert.equal(heroDrawSize(islandViewportZoom(600)),198);
 assert.equal(heroDrawSize(islandViewportZoom(900)),198);
});

test('larger hero uses one uniform multiplier at every positive scene scale',()=>{
 for(const zoom of [.72,.82,1,1.15])assert.ok(Math.abs(heroDrawSize(zoom)/(132*zoom)-1.5)<1e-10);
 for(const zoom of [0,-1,NaN])assert.equal(heroDrawSize(zoom),198);
});
