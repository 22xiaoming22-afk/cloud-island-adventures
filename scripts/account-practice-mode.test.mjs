import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceMode,selectPracticeMode} from '../outputs/sky-island-preview/rig/practiceMode.mjs';
test('tab preference switches both ways; neither a forged hint nor a previous entitled login grants a mode',()=>{
 const values=new Map(),win=new EventTarget();win.sessionStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 let notices=0;win.addEventListener('skysprig-practice-mode-change',()=>notices++);
 assert.equal(practiceMode(true,win),'phrases');assert.equal(selectPracticeMode('speaking',false,win),false);assert.equal(notices,0);
 assert.equal(selectPracticeMode('speaking',true,win),true);assert.equal(practiceMode(true,win),'speaking');assert.equal(practiceMode(false,win),'phrases');
 assert.equal(selectPracticeMode('phrases',true,win),true);assert.equal(practiceMode(true,win),'phrases');assert.equal(notices,2);
 assert.equal(selectPracticeMode('forged',true,win),false);assert.equal(practiceMode(true,{get sessionStorage(){throw Error()}}),'phrases');
 let owner='11111111-1111-4111-8111-111111111111';win.localStorage={getItem:()=>owner};selectPracticeMode('speaking',true,win);
 owner='22222222-2222-4222-8222-222222222222';assert.equal(practiceMode(true,win),'phrases');
 owner='11111111-1111-4111-8111-111111111111';assert.equal(practiceMode(false,win),'phrases');assert.equal(practiceMode(true,win),'speaking');

 const other='22222222-2222-4222-8222-222222222222';
 assert.equal(practiceMode(true,win,other),'phrases','online account ignores the legacy owner preference');
 assert.equal(selectPracticeMode('speaking',true,win,other),true);
 assert.equal(selectPracticeMode('phrases',true,win,owner),true);
 assert.equal(practiceMode(true,win,other),'speaking');
 assert.equal(practiceMode(true,win,owner),'phrases');
 assert.equal(practiceMode(false,win,other),'phrases');
});
