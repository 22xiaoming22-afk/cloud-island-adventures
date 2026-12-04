import assert from 'node:assert/strict';
import {test} from 'node:test';
import {rareArmorLoadout} from '../outputs/sky-island-preview/rig/rareGearUI.mjs';
import {weaponMenuEntries} from '../outputs/sky-island-preview/equipment.mjs';
import {flightAttackFrame,groundToolFrame} from '../outputs/sky-island-preview/rig/flightAttackArt.mjs';

test('changing the painted arm never reflects a ground tool toward the wrong target at contact',()=>{
  for(const heroGender of ['boy','girl'])for(const bodyAtlas of [null,'armor'])for(const direction of ['left','right']){
    for(const id of ['jade-compass-staff','silk-lantern-pole','amber-bell-staff','cloud-rake','cloud-folding-fan',
      'ribbon-gym-baton','bamboo-butterfly-net','feather-whisk','cloud-pinwheel','cloud-wood-paddle','lotus-ladle',
      'moon-tambourine','pearl-maraca','lotus-rattle','crystal-tuning-fork','pearl-hand-bell']){
      const p=groundToolFrame({heroGender,bodyAtlas},id,direction,.5);
      const tipX=Math.sin(p.angle)*(p.mirror?-1:1);
      assert.ok(tipX*(direction==='right'?1:-1)>.25,[heroGender,bodyAtlas,direction,id,tipX].join('/'));
    }
  }
});

const profiles = [
  {outfit: 'cloud-robes', heroGender: 'boy'},
  {outfit: 'cloud-robes', heroGender: 'girl'},
  {outfit: 'cloud-robes', heroGender: 'boy', bodyAtlas: 'water-armor'},
  {outfit: 'cloud-robes', heroGender: 'girl', bodyAtlas: 'water-armor'},
];
const directions = ['front','back','left','right'];
const progress = [0,.31,.51,.83];

test('a girl without an equipped outfit can use every flight attack with her default robes', () => {
  for (const loadout of [undefined, Object.freeze({})]) {
    const actor = rareArmorLoadout({backpack: {heroGender: 'girl'}, loadout});
    assert.equal(actor.heroGender, 'girl');
    assert.equal(actor.outfit, 'cloud-robes');
    for (const [weapon] of weaponMenuEntries()) for (const facing of directions) {
      const pose = flightAttackFrame(actor, weapon, facing, .51);
      assert.equal(pose?.key, 'cloud-robes-girl', weapon + '/' + facing);
    }
  }
});

test('fitted flight actions have a registered hand inside every full-body cel', () => {
  for (const [weapon] of weaponMenuEntries()) {
    for (const loadout of profiles) for (const direction of directions) {
      for (const [index, phase] of progress.entries()) {
        const pose = flightAttackFrame(loadout, weapon, direction, phase);
        const label = [weapon,loadout.bodyAtlas??loadout.outfit,loadout.heroGender,direction,index].join('/');
        assert.ok(pose,label);
        assert.equal(pose.frame,index,label);
        const [x,y,width,height] = pose.cell, [gx,gy,occlusion] = pose.grip;
        assert.ok(x <= gx && gx < x+width && y <= gy && gy < y+height,label);
        if (weapon === 'jade-flute') {
          const [, , , , secondX, secondY] = pose.grip;
          assert.ok(x <= secondX && secondX < x+width && y <= secondY && secondY < y+height,label);
        }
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
