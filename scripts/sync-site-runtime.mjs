import fs from 'node:fs';
const source=new URL('../src/modules/Network/siteRuntime.mjs',import.meta.url);
const output=new URL('../outputs/sky-island-preview/rig/siteRuntime.mjs',import.meta.url);
fs.copyFileSync(source,output);
console.log('Site URL policy and browser-only connection bridge refreshed.');
