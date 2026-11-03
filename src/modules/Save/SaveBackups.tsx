"use client";

import { useRef, useState } from "react";
import { exportSlotBackup, importSlotBackup, inspectSlotBackup, loadActiveSlot, restoreSlotBackup, saveHealth, hasPreviousBackup, type SaveSlot } from "./storage";
import {isAccountGame} from './accountGame';
import styles from './SaveBackups.module.css';

export function SaveBackups() {
  const [slot, setSlot] = useState<SaveSlot>(loadActiveSlot);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const status = saveHealth(slot);
  const account=isAccountGame();
  const label = account?"我的冒險":slot === "test" ? "Parent Test" : `Slot ${slot}`;
  const report = (action: () => void) => {
    try { action(); } catch (error) { setMessage(error instanceof Error ? error.message : "Backup failed. Your save is unchanged."); }
  };
  function download() {
    report(() => {
      const text = exportSlotBackup(slot);
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = `adventure-slot-${slot}-${new Date().toISOString().slice(0, 10)}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(`${label} 已下載。本檔含學習文字紀錄，請私下保管。`);
    });
  }
  return <section className={`dashboard-panel ${styles.panel}`} aria-label="Save and backups">
    <div className="dashboard-section-title"><div><p>SAVE &amp; BACKUPS</p><h2>存檔與備份</h2></div></div>
    <p>只在這台裝置處理，不會上傳。{account?"只處理你目前帳號的進度。":"一次只處理所選 Slot，其餘不變。"}空島在另一個網址儲存，請另外使用島內的 Export backup。</p>
    {!account&&<label>選擇存檔 <select aria-label="Backup slot" value={String(slot)} onChange={event => { setSlot(event.target.value === "test" ? "test" : Number(event.target.value) as SaveSlot); setPending(null); setMessage(""); }}>
      <option value="1">Slot 1</option><option value="2">Slot 2</option><option value="3">Slot 3</option><option value="test">Parent Test</option>
    </select></label>}
    <p role="status">{label} · {{saved:"本機存檔正常",empty:"尚無存檔",recovered:"原存檔損壞，目前使用上一份備份；請先下載備份",damaged:"存檔無法讀取，已保留原檔；請匯入備份，勿重新開始",unavailable:"無法使用瀏覽器儲存空間","write-failed":"上次儲存失敗，舊存檔仍保留；請先下載備份並檢查儲存空間"}[status] || status}</p>
    <div className={styles.actions}>
      <button type="button" disabled={!["saved","recovered","write-failed"].includes(status)} onClick={download}>下載 {label} 備份</button>
      <button type="button" onClick={() => file.current?.click()}>匯入同一 Slot 備份</button>
      <button type="button" disabled={!hasPreviousBackup(slot)} onClick={() => { if (confirm(`恢復 ${label} 的上一份本機存檔？`)) report(() => { restoreSlotBackup(slot); location.reload(); }); }}>恢復上一份</button>
    </div>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={async event => {
      const selected = event.target.files?.[0]; event.target.value = ""; if (!selected) return;
      try { if (selected.size > 10_000_000) throw Error("This backup is too large."); const text = await selected.text(); inspectSlotBackup(text, slot); setPending(text); setMessage(""); }
      catch (error) { setPending(null); setMessage(error instanceof Error ? error.message : "備份無效，原存檔不變。"); }
    }}/>
    {pending && <div className={styles.confirm} role="group" aria-label="Confirm restore"><p>已確認是 {label} 備份。是否取代該 Slot？取代前會保留上一份本機存檔。</p><button type="button" onClick={() => report(() => { importSlotBackup(pending, slot); location.reload(); })}>確認恢復 {label}</button> <button type="button" onClick={() => setPending(null)}>取消</button></div>}
    {message && <p role="alert">{message}</p>}
  </section>;
}
