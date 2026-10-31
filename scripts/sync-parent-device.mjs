import fs from 'node:fs';
for(const [sourceName,targetName]of [['devicePolicy.mjs','parentDevicePolicy.mjs'],['parentSession.mjs','parentSession.mjs']]){
 const source=new URL('../src/modules/ParentAccess/'+sourceName,import.meta.url);
 const output=new URL('../outputs/sky-island-preview/rig/'+targetName,import.meta.url);
 fs.copyFileSync(source,output);
}
console.log('Parent device policy synchronized; no save data was read.');
