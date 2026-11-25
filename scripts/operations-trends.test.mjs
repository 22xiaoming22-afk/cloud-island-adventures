import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {periodLabel,trendTicks} from '../src/app/parents/operations/trendDisplay.ts';

const require=createRequire(import.meta.url);
function component(){
 const source=readFileSync(new URL('../src/app/parents/operations/OperationsHistory.tsx',import.meta.url),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText;
 const mod={exports:{}};
 const load=id=>id==='./trendDisplay'?{periodLabel,trendTicks}:id.endsWith('.css')?{__esModule:true,default:new Proxy({}, {get:(_,key)=>key})}:require(id);
 new Function('require','exports',code)(load,mod.exports);
 return mod.exports.OperationsHistory;
}
const periods=[
 {start:'2026-11-22',end:'2026-11-22',registered:0,active:null,returning:null,speechSeconds:null},
 {start:'2026-11-23',end:'2026-11-23',registered:2,active:0,returning:0,speechSeconds:0},
 {start:'2026-11-24',end:'2026-11-24',registered:1,active:12,returning:2,speechSeconds:2340},
];
function render(metric,data=periods){
 return renderToStaticMarkup(createElement(component(),{filters:{metric,days:7,bucket:1,page_no:1},data:{players:[],periods:data,activitySince:'2026-11-23'},registered:0,areas:{}}));
}
test('trend axis has readable integer ticks, preserves zero and omits a wholly unknown scale',()=>{
 assert.deepEqual(trendTicks([null,null]),[]);
 assert.deepEqual(trendTicks([null,0]),[0,1]);
 assert.deepEqual(trendTicks([1,0]),[0,1]);
 assert.deepEqual(trendTicks([12,0]),[0,5,10,15]);
 assert.deepEqual(trendTicks([2340,null]),[0,1000,2000,3000]);
 assert.equal(periodLabel('2026-11-24','2026-11-24'),'11/24');
 assert.equal(periodLabel('2026-12-28','2027-01-03'),'12/28–01/03');
});
test('the rendered chart shows dates, exact numbers and different marks for missing and zero',()=>{
 const html=render('active');
 assert.match(html,/活躍玩家（人）/);
 assert.match(html,/最近一期 11\/24：<b>12 人<\/b>/);
 assert.match(html,/class="barValue" data-missing="true"[^>]*>—<\/span>/);
 assert.match(html,/class="barValue" data-missing="false"[^>]*>0<\/span>/);
 assert.match(html,/class="barValue" data-missing="false"[^>]*>12<\/span>/);
 assert.equal([...html.matchAll(/class="chartBar"/g)].length,1);
 assert.match(html,/class="barDate"[^>]*>11\/22<\/span>/);
 assert.match(html,/2026-11-24：12 人/);
 assert.match(render('speechSeconds'),/口說用量（秒）.+2,340 秒/);
 assert.match(render('registered',[]),/這段期間沒有可顯示的資料/);
});
