import assert from 'node:assert/strict';
import {test} from 'node:test';
import {heroDrawSize,islandViewportZoom} from '../outputs/sky-island-preview/rig/heroSize.mjs';

test('island scale keeps the narrow viewport threshold independent of the menu layout',()=>{
 assert.equal(heroDrawSize(islandViewportZoom(599)),108.24);
 assert.equal(heroDrawSize(islandViewportZoom(600)),132);
 assert.equal(heroDrawSize(islandViewportZoom(900)),132);
});
