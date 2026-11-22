'use client';

import {useState} from 'react';
import {learnedWordSummary} from './learnedWordSummary';

export function LearnedWords({scope,progress}:{scope:string;progress:unknown}){
 const [words,setWords]=useState<ReturnType<typeof learnedWordSummary>|null>(null);
 if(!words)return <button type="button" onClick={()=>setWords(learnedWordSummary(scope,progress))}>學會的單字</button>;
 const correct=words.filter(row=>row.learned);
 const heard=words.filter(row=>!row.learned&&row.miss===0);
 const review=words.filter(row=>row.miss>0).sort((a,b)=>b.miss-a.miss);
 return <section aria-label="學會的單字">
  <h2>學會的單字</h2>
  <p>答對過表示孩子曾在遊戲裡答對。點讀與複習細節來自這台裝置的紀錄。</p>
  <h3>答對過（{correct.length}）</h3>
  {correct.length>0?<ul>{correct.map(row=><li key={row.word}><span lang="en">{row.word}</span> · {row.zh}</li>)}</ul>:<p>還沒有答對紀錄。</p>}
  <h3>接觸過（{heard.length}）</h3>
  {heard.length>0?<ul>{heard.map(row=><li key={row.word}><span lang="en">{row.word}</span> · {row.zh}</li>)}</ul>:<p>還沒有其他接觸紀錄。</p>}
  <h3>待複習（{review.length}）</h3>
  {review.length>0?<ul>{review.map(row=><li key={row.word}><span lang="en">{row.word}</span> · {row.zh} · 答錯 {row.miss} 次</li>)}</ul>:<p>目前沒有記錄到需要再練習的單字。</p>}
  <button type="button" onClick={()=>setWords(null)}>收起單字紀錄</button>
 </section>;
}
