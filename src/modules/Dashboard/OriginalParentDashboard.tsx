"use client";
import type { SaveData } from "@/modules/Save/storage";
import { SaveBackups } from "@/modules/Save/SaveBackups";
import { VoiceUsage } from "./VoiceUsage";
import { normalizeSpeakingLevel } from "@/modules/Speaking/speakingLevels";

export function OriginalParentDashboard({save,onBack}:{save:SaveData;onBack:()=>void}) {
  const words=Object.entries(save.learner.spokenWordStats).sort((a,b)=>b[1].totalUses-a[1].totalUses);
  const completed=Object.values(save.cultivation.completed).filter(n=>n>0).length;
  return <main className="game-shell parent-dashboard">
    <header className="parent-dashboard-bar"><button onClick={onBack}>‹ Back / 返回</button><h1>Parent Dashboard / 家長紀錄</h1><span>Local save only / 本機存檔</span></header>
    <section className="dashboard-content">
      <section className="dashboard-hero"><div><h2>Sky Palace &amp; Cloudhaven</h2><p>Speaking / 口說：Level {normalizeSpeakingLevel(save.settings.speakingLevel)}</p><p>Sky Palace rescues / 天宮救援：{completed}</p>
        <a href="/labs/speaking-settings">Speaking settings / 口說設定 →</a><p><a href="/labs/speaking-questions">Questions &amp; pictures / 題目與圖片 →</a></p></div></section>
      <p className="dashboard-warning">Game observations, not a school assessment. / 這是遊戲觀察，不是正式能力評量。保留舊存檔的歷史學習紀錄，不會冒充本次原創冒險的成果。</p>
      <SaveBackups /><VoiceUsage />
      <section className="dashboard-section"><h2>Speaking history / 口說歷史</h2><p>{save.learning.attempts} attempts / 次作答 · {save.learning.correctAnswers} understood / 次意思正確</p>
        <h3>Words used / 曾說過的單字</h3><p>{words.length} words / 個單字</p>
        <div className="metric-grid">{words.slice(0,100).map(([word,record])=><article className="metric-card" key={word}><strong>{word}</strong><p>{record.totalUses} uses / 次使用 · {record.successfulUses} successful / 次成功使用</p></article>)}</div>
        <details><summary>Recent answers / 最近回答</summary>{save.learner.recentUtterances.map((item,i)=><p key={item.at+":"+i}>{item.text||item.words.join(" ")} — {item.correct?"Understood / 意思正確":"Try again / 再試一次"}</p>)}</details>
      </section>
    </section>
  </main>;
}
