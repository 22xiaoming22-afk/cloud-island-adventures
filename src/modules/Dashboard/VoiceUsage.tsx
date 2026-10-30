"use client";
import { useEffect, useState } from 'react';
import { readUsage, USAGE_EVENT, USAGE_KEY, type UsageRow } from '@/modules/Speaking/usageMeter';
import styles from './VoiceUsage.module.css';

export function VoiceUsage() {
  const [rows, setRows] = useState<UsageRow[]>([]);
  useEffect(() => { const refresh = () => setRows(readUsage().rows); refresh(); window.addEventListener(USAGE_EVENT, refresh); window.addEventListener('storage', refresh); return () => { window.removeEventListener(USAGE_EVENT, refresh); window.removeEventListener('storage', refresh); }; }, []);
  const responses = rows.reduce((n, row) => n + row.responses, 0), answers = rows.reduce((n, row) => n + row.evaluations, 0);
  const unknown = rows.some(row => row.estimatedUSD === null), cost = rows.reduce((n, row) => n + (row.estimatedUSD ?? 0), 0);
  return <section className={`dashboard-section ${styles.panel}`} aria-label="本機語音用量">
    <div className="dashboard-section-title"><div><p>LOCAL API USAGE</p><h2>語音用量與費用估算</h2></div></div>
    <p>此瀏覽器全部 Slot 的用量合計（含既有紀錄）；從啟用後開始，不含啟用前用量、預錄製作費或其他裝置。</p>
    <div className={styles.metrics}>
      <div><span>估算合計</span><strong>{unknown ? '資料不完整' : `US$${cost.toFixed(5)}`}</strong><span>不是帳單或費用上限</span></div>
      <div><span>判題次數（含重答）</span><strong>{answers} 次</strong><span>共 {responses} 次 API 回應；{rows.reduce((n, row) => n + row.incomplete, 0)} 次未完成</span></div>
      <div><span>每次判題分攤</span><strong>{answers && !unknown ? `US$${(cost / answers).toFixed(5)}` : '尚無完整資料'}</strong><span>含即時語音回應費用</span></div>
    </div>
    <p>文字輸入／輸出：{rows.reduce((n, r) => n + r.textInput, 0)}／{rows.reduce((n, r) => n + r.textOutput, 0)} tokens · 音訊輸入／輸出：{rows.reduce((n, r) => n + r.audioInput, 0)}／{rows.reduce((n, r) => n + r.audioOutput, 0)} tokens</p>
    <p className={styles.note}>模型：{[...new Set(rows.map(row => row.model))].join('、') || '尚無用量'}。依 2026-10-19 單價估算並扣除快取優惠。缺漏、斷線及未知模型可能無法估價；日期以 UTC 分組。</p>
    <p>只存日期、模型與數量，不含回答、錄音或孩子身分。清除瀏覽器資料會移除此統計。</p>
    <button onClick={() => { const blob = new Blob([JSON.stringify({ ...readUsage(), seen: undefined }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${USAGE_KEY}.json`; a.click(); URL.revokeObjectURL(url); }}>下載用量統計</button>
  </section>;
}
