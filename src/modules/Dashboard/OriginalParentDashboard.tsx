"use client";
import {LearnedWords} from './LearnedWords';
import type { SaveData } from "@/modules/Save/storage";
import { SaveBackups } from "@/modules/Save/SaveBackups";
import { VoiceUsage } from "./VoiceUsage";
import { normalizeSpeakingLevel } from "@/modules/Speaking/speakingLevels";
import {normalizePhraseProgress} from '@/modules/PhraseAdventure/content.mjs';

export function OriginalParentDashboard({save,slot,onBack,speakingAllowed=false,onSpeaking,onPhrases}:{save:SaveData;slot:string;onBack:()=>void;speakingAllowed?:boolean;onSpeaking?:()=>void;onPhrases?:()=>void}) {
  const words=speakingAllowed?Object.entries(save.learner.spokenWordStats).sort((a,b)=>b[1].totalUses-a[1].totalUses):[];
  const completed=Object.values(save.cultivation.completed).filter(n=>n>0).length;
  const phrases=normalizePhraseProgress(save.phraseAdventure),understood=Object.values(phrases.questions).filter(question=>question.correct).length;
  return <main className="game-shell parent-dashboard">
    <header className="parent-dashboard-bar"><button onClick={onBack}>‹ Back / 返回</button><h1>Parent Dashboard / 家長紀錄</h1><span>Local save only / 本機存檔</span></header>
    <section className="dashboard-content">
      <section className="dashboard-section"><LearnedWords scope={slot} progress={save.phraseAdventure}/></section>
      <section className="dashboard-hero"><div><h2>Phrase Adventure / 情境句子</h2><p>Listen, read, and choose. / 聽句子、看情境、選答案。</p><p>{understood} questions understood / 題已理解</p><p>Vocabulary and listening practice only. / 詞彙與聽力練習，不是口說成績。</p>{onPhrases&&<button onClick={onPhrases}>Continue the story / 繼續故事</button>}</div></section>
      {speakingAllowed&&<section className="dashboard-hero"><div><h2>Speaking mode / 口說模式</h2><p>Level {normalizeSpeakingLevel(save.settings.speakingLevel)}</p><p>Sky Palace rescues / 天宮救援：{completed}</p>{onSpeaking&&<button onClick={onSpeaking}>Open Speaking mode / 進入口說模式</button>}<p><a href="/labs/speaking-settings">Speaking settings / 口說設定 →</a></p><p><a href="/labs/speaking-questions">Questions &amp; pictures / 題目與圖片 →</a></p></div></section>}
      <p className="dashboard-warning">Game observations, not a school assessment. / 這是遊戲觀察，不是正式能力評量。保留舊存檔的歷史學習紀錄，不會冒充本次原創冒險的成果。</p>
      <SaveBackups />{speakingAllowed&&<VoiceUsage />}
      {speakingAllowed&&<section className="dashboard-section"><h2>Speaking history / 口說歷史</h2><p>{save.learning.attempts} attempts / 次作答 · {save.learning.correctAnswers} understood / 次意思正確</p>
        <h3>Words used / 曾說過的單字</h3><p>{words.length} words / 個單字</p>
        <div className="metric-grid">{words.slice(0,100).map(([word,record])=><article className="metric-card" key={word}><strong>{word}</strong><p>{record.totalUses} uses / 次使用 · {record.successfulUses} successful / 次成功使用</p></article>)}</div>
        <details><summary>Recent answers / 最近回答</summary>{save.learner.recentUtterances.map((item,i)=><p key={item.at+":"+i}>{item.text||item.words.join(" ")} — {item.correct?"Understood / 意思正確":"Try again / 再試一次"}</p>)}</details>
      </section>}
    </section>
  </main>;
}
