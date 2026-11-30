import assert from 'node:assert/strict';
import {test} from 'node:test';
import {weaponMenuEntries} from '../outputs/sky-island-preview/equipment.mjs';
import {flightAttackFrame} from '../outputs/sky-island-preview/rig/flightAttackArt.mjs';

const profiles = [
  {outfit: 'cloud-robes', heroGender: 'boy'},
  {outfit: 'cloud-robes', heroGender: 'girl'},
  {outfit: 'cloud-robes', heroGender: 'boy', bodyAtlas: 'water-armor'},
  {outfit: 'cloud-robes', heroGender: 'girl', bodyAtlas: 'water-armor'},
];
const directions = ['front','back','left','right'];
const progress = [0,.31,.51,.83];
const pending = new Set(['cloud-wood-paddle','jade-compass-staff','cloud-rake','silk-lantern-pole','amber-bell-staff','jade-flute']);

test('fitted flight actions have a registered hand inside every full-body cel', () => {
  for (const [weapon] of weaponMenuEntries()) {
    for (const loadout of profiles) for (const direction of directions) {
      for (const [index, phase] of progress.entries()) {
        const pose = flightAttackFrame(loadout, weapon, direction, phase);
        const label = [weapon,loadout.bodyAtlas??loadout.outfit,loadout.heroGender,direction,index].join('/');
        if (pending.has(weapon)) {
          assert.equal(pose,null,label);
          continue;
        }
        assert.ok(pose,label);
        assert.equal(pose.frame,index,label);
        const [x,y,width,height] = pose.cell, [gx,gy,occlusion] = pose.grip;
        assert.ok(x <= gx && gx < x+width && y <= gy && gy < y+height,label);
        assert.ok(Number.isFinite(pose.angle) && Number.isFinite(occlusion) && occlusion !== 0,label);
      }
    }
  }
});

test('the default and saved Wooden Sword IDs share artwork and fit', () => {
  for (const loadout of profiles) for (const direction of directions) {
    for (const phase of progress) {
      assert.deepEqual(flightAttackFrame(loadout,'practice',direction,phase),
        flightAttackFrame(loadout,'wooden-spirit-sword',direction,phase));
    }
  }
});
