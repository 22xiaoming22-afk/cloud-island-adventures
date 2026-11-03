import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import art from '../src/modules/PhraseAdventure/wordArt.json' with {type:'json'};
import main from '../src/modules/PhraseAdventure/trailGloss.json' with {type:'json'};
import extra from '../src/modules/PhraseAdventure/trailExtraGloss.json' with {type:'json'};

test('all illustrated vocabulary kinds resolve to a shipped raster painting',()=>{
 const gloss={...extra,...main};
 for(const [word,[,kind]] of Object.entries(gloss))if(kind)assert.ok(art.kinds[kind],word+': '+kind);
 for(const [word,id] of Object.entries(art.words)){assert.ok(gloss[word],word);assert.ok(art.kinds[id],id);}
 for(const [id,url] of Object.entries(art.kinds)){
  assert.match(url,/^\/assets\/cultivation\/word-window-v[12]\/[a-z-]+\.webp$/);
  const b=fs.readFileSync(new URL('../public'+url,import.meta.url));assert.equal(b.toString('ascii',8,12),'WEBP',id);
 }
 assert.notEqual(art.words.river,art.words.puddle);assert.notEqual(art.words.cub,gloss.paw[1]);assert.notEqual(art.words.flask,gloss.jug[1]);
});
