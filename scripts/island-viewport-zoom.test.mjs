import assert from 'node:assert/strict';
import {test} from 'node:test';
import {heroDrawSize,ISLAND_HERO_BASE_SIZE,islandViewportZoom} from '../outputs/sky-island-preview/rig/heroSize.mjs';

test('island scale keeps the narrow viewport threshold independent of the menu layout',()=>{
 assert.equal(heroDrawSize(islandViewportZoom(599),ISLAND_HERO_BASE_SIZE),ISLAND_HERO_BASE_SIZE*.82);
 assert.equal(heroDrawSize(islandViewportZoom(600),ISLAND_HERO_BASE_SIZE),ISLAND_HERO_BASE_SIZE);
 assert.equal(heroDrawSize(islandViewportZoom(900),ISLAND_HERO_BASE_SIZE),ISLAND_HERO_BASE_SIZE);
});

test('the island and indoor scenes use the same display size at every positive scene scale',()=>{
 for(const zoom of [.72,.82,1,1.15])assert.ok(Math.abs(heroDrawSize(zoom,ISLAND_HERO_BASE_SIZE)/heroDrawSize(zoom)-1)<1e-10);
 for(const zoom of [.72,.82,1,1.15])assert.ok(Math.abs(heroDrawSize(zoom)/(132*zoom)-1.2)<1e-10);
 for(const zoom of [0,-1,NaN])assert.equal(heroDrawSize(zoom),ISLAND_HERO_BASE_SIZE);
});
