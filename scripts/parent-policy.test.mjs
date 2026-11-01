import test from 'node:test';
import assert from 'node:assert/strict';
import {authRequired,parentConfig,safeReturnPath,normalizeInviteCode} from '../src/modules/ParentAccess/policy.mjs';
const env=()=>({SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:['sb','publishable','x'.repeat(32)].join('_'),CLOUD_ISLAND_SITE_URL:'https://game.example'});
test('network and production require verified parent access; old local development remains separate',()=>{
 assert.equal(authRequired({}),false);assert.equal(authRequired({NODE_ENV:'production'}),true);assert.equal(authRequired({CLOUD_ISLAND_NETWORK_PREVIEW:'1'}),true);
});
test('only full, HTTPS or loopback setup and a publishable key are accepted',()=>{
 assert.equal(parentConfig({}).status,'missing');assert.equal(parentConfig(env()).configured,true);assert.equal(parentConfig(env()).secure,true);
 assert.equal(parentConfig({...env(),CLOUD_ISLAND_SITE_URL:'http://localhost:3004'}).secure,false);
 for(const bad of ['http://game.example','https://'+['user','pass'].join(':')+'@game.example','https://game.example/path','https://game.example/?secret=fixture','javascript:fixture'])assert.equal(parentConfig({...env(),CLOUD_ISLAND_SITE_URL:bad}).configured,false);
 for(const key of ['fixture','sb_secret_'+ 'x'.repeat(32)])assert.equal(parentConfig({...env(),SUPABASE_PUBLISHABLE_KEY:key}).configured,false);
 const jwt=role=>[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({role})).toString('base64url'),'synthetic'].join('.');
 assert.equal(parentConfig({...env(),SUPABASE_PUBLISHABLE_KEY:jwt('anon')}).configured,true);
 assert.equal(parentConfig({...env(),SUPABASE_PUBLISHABLE_KEY:jwt('service_role')}).configured,false);
});
test('return links cannot escape the game, use encoded separators or loop into authentication',()=>{
 for(const value of ['https://evil.example','//evil.example','/\\evil.example','/%2f%2fevil.example','/%255c%255cevil.example','/island/%2e%2e/parents/login','/parents/login','/auth/confirm','/labs/mission?x=%0d%0aX:bad',null,'/'.repeat(2100),'/login','/signup','/forgot-password','/play/other','/room/other','/account/other','/playground','/roommate','/accounting','/PLAY','/ROOM','/ACCOUNT','/play%2fother','/%252f%252fevil.example'])assert.equal(safeReturnPath(value),'/play',String(value));
 for(const value of ['/','/play','/room','/account','/room?slot=2','/play?view=home','/labs/cloudhaven-link?launch=1&slot=2','/island/?slot=test','/island/starter.html?slot=3'])assert.equal(safeReturnPath(value),value);
});
test('invite spelling can be grouped but never coerced from unrelated data',()=>{
 const code='ab'.repeat(16);assert.equal(normalizeInviteCode(code.toUpperCase().match(/.{4}/g).join('-')),code);
 for(const value of [undefined,{},'x'.repeat(32),'ab'.repeat(15),code+'\n',code+'?x=1'])assert.equal(normalizeInviteCode(value),null);
});
