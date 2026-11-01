'use client';
import {useState} from 'react';
import {cloudBundle,validateCloudBundle,MAX_BYTES,type CloudBundle} from './payload.mjs';
import {readDeviceSlot,restoreEmptyDevice,verifyCloudAccount,validateIslandForGame,downloadBackup} from './local';
import {CLOUD_SAVE_POLICY} from './constants';
import styles from './CloudSavePanel.module.css';
type Version={revision:number;savedAt:string};
type Slot={slot:number;revision:number;savedAt:string;empty:boolean;versions:Version[]|null};
const errorText:Record<string,string>={conflict:'雲端已有較新版本，尚未覆蓋。請重新查看雲端版本，再決定要儲存哪一份。',rate_limited:'儲存太頻繁，請稍後再試；每個 Slot 每天最多儲存 100 次。',account_changed:'登入帳號已改變，請重新整理。',access_required:'請重新登入並確認遊戲資格。',unavailable:'雲端服務暫時無法使用，本機進度未變動。'};
export function CloudSavePanel({accountId}:{accountId:string}){
 const [slot,setSlot]=useState(1),[slots,setSlots]=useState<Slot[]|null>(null),[main,setMain]=useState<unknown>(null),[island,setIsland]=useState<unknown>(null);
 const [candidate,setCandidate]=useState<CloudBundle|null>(null),[loaded,setLoaded]=useState<{payload:CloudBundle;revision:number}|null>(null);
 const [consent,setConsent]=useState(false),[replace,setReplace]=useState(false),[closed,setClosed]=useState(false),[noIsland,setNoIsland]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const remote=slots?.find(value=>value.slot===slot);
 async function call(path='/api/cloud-save',options:RequestInit={}){
  const response=await fetch(path,{...options,credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
  const result=await response.json();if(!response.ok)throw Error(errorText[result.error]||'操作未完成，本機進度未變動。');
  if(result.accountId!==accountId)throw Error('登入帳號已改變，請重新整理。');return result.data;
 }
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setMessage('');try{await verifyCloudAccount(accountId);await action();}catch(error){setMessage(error instanceof Error?error.message:'操作未完成。');}finally{setBusy(false);}}
 async function refresh(){const data=await call();setSlots(data.slots);setReplace(false);}
 function changeSlot(next:number){setSlot(next);setMain(null);setIsland(null);setCandidate(null);setLoaded(null);setConsent(false);setReplace(false);setNoIsland(false);setMessage('');}
 async function file(event:React.ChangeEvent<HTMLInputElement>,kind:'main'|'island'){
  const selected=event.target.files?.[0];event.target.value='';if(!selected)return;
  await run(async()=>{if(selected.size>MAX_BYTES)throw Error('備份超過 4 MB。');const raw=JSON.parse(await selected.text());
   if(raw.format==='skysprig-cloud-slot'){const bundle=validateCloudBundle(raw);if(bundle.slot!==slot)throw Error('請選擇同一 Slot。');await validateIslandForGame(bundle.island);setMain(bundle.main);setIsland(bundle.island);setCandidate(bundle);setNoIsland(bundle.island===null);}
   else {if(kind==='main')setMain(raw);else setIsland(raw);setCandidate(null);}setMessage('檔案只在這台裝置讀取，尚未上傳。');});
 }
 const downloaded=(value:CloudBundle)=>{downloadBackup(value,`skysprig-slot-${value.slot}-backup.json`);};
 return <main className={styles.shell} lang="zh-Hant"><div className={styles.card}>
  <p className={styles.brand}>SKYSPRIG · 家長管理</p><h1>帳號雲端存檔</h1><p>手動儲存遊戲進度，換裝置時再載入。每個 Slot 保留最近 3 個雲端版本。</p>
  <p className={styles.notice}>包含房間、裝備、背包、任務與空島進度及人物暱稱；不含錄音、口說逐字稿或完整口說歷程。Parent Test 不會上傳。請先關閉其他遊戲分頁。</p>
  <div className={styles.toolbar}><label>選擇存檔 <select value={slot} disabled={busy} onChange={e=>changeSlot(Number(e.target.value))}><option value="1">Slot 1</option><option value="2">Slot 2</option><option value="3">Slot 3</option></select></label><button disabled={busy} onClick={()=>run(refresh)}>查看／重新整理雲端版本</button></div>
  {slots&&<p>Slot {slot}：{remote&&!remote.empty?`雲端版本 ${remote.revision} · ${new Date(remote.savedAt).toLocaleString('zh-TW')}`:'尚無雲端進度'}</p>}
  <section><h2>1. 準備要儲存的進度</h2><button disabled={busy} onClick={()=>run(async()=>{const value=await readDeviceSlot(slot,accountId);setMain(value.main);setIsland(value.island);setCandidate(value);setNoIsland(value.island===null);setMessage('已讀取這台裝置的指定 Slot，尚未上傳。');})}>讀取這台裝置的 Slot {slot}</button>
   <p>從舊的 localhost 搬移時，請在舊遊戲分別匯出「房間／任務」與「空島」的同一 Slot 備份，再選擇檔案。原始檔不會被移除。</p>
   <label className={styles.field}>房間／任務備份（或整包雲端備份）<input disabled={busy} type="file" accept=".json,application/json" onChange={e=>void file(e,'main')}/></label>
   <label className={styles.field}>空島備份<input disabled={busy} type="file" accept=".json,application/json" onChange={e=>void file(e,'island')}/></label>
   <label className={styles.check}><input disabled={busy||!!island} type="checkbox" checked={noIsland} onChange={e=>setNoIsland(e.target.checked)}/>這個 Slot 還沒有空島進度，只儲存房間／任務。</label>
   <button disabled={busy||!main||(!island&&!noIsland)} onClick={()=>run(async()=>{const value=cloudBundle(main,island,slot);await validateIslandForGame(value.island);setCandidate(value);setMessage('備份格式與 Slot 已確認，口說歷程已排除，尚未上傳。');})}>檢查備份</button>
   {candidate&&<p>已準備 Slot {candidate.slot}：房間／任務{candidate.island?'＋空島':'（無空島）'}。<button onClick={()=>downloaded(candidate)}>先下載這份完整進度備份</button></p>}
  </section>
  <section><h2>2. 儲存到這個帳號</h2><label className={styles.check}><input disabled={busy} type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>我同意將上列遊戲進度與人物暱稱儲存在此帳號的東京 Supabase 資料庫，供換裝置還原；不包含錄音與口說逐字稿。</label>
   {remote&&!remote.empty&&<label className={styles.check}><input disabled={busy} type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)}/>我確認以準備好的進度建立下一個雲端版本；舊版只保留最近 3 份。</label>}
   <button disabled={busy||!candidate||slots===null||!consent||(!!remote&&!remote.empty&&!replace)} onClick={()=>run(async()=>{
    if(!candidate||candidate.slot!==slot)throw Error('請重新準備此 Slot。');
    const result=await call('/api/cloud-save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accountId,slot,revision:remote?.revision??0,requestId:crypto.randomUUID(),policy:CLOUD_SAVE_POLICY,payload:candidate})});
    await refresh();setMessage(`雲端版本 ${result.revision} 已儲存。本機原始進度未變動。`);
   })}>儲存到雲端</button>
  </section>
  <section><h2>3. 從雲端載入</h2>{remote?.versions?.map(version=><button disabled={busy} key={version.revision} onClick={()=>run(async()=>{
   const row=await call(`/api/cloud-save?slot=${slot}&revision=${version.revision}`);if(!row)throw Error('此版本已不存在，請重新整理。');
   const payload=validateCloudBundle(row.payload);if(payload.slot!==slot)throw Error('版本與 Slot 不一致。');setLoaded({payload,revision:row.revision});setMessage('已讀取雲端版本，尚未改動這台裝置。');
  })}>讀取版本 {version.revision} · {new Date(version.savedAt).toLocaleString('zh-TW')}</button>)}
   {loaded&&<><p>已讀取 Slot {loaded.payload.slot}，版本 {loaded.revision}。</p><div className={styles.toolbar}><button onClick={()=>downloaded(loaded.payload)}>下載完整備份</button><button onClick={()=>downloadBackup(loaded.payload.main,`adventure-slot-${slot}.json`)}>下載房間／任務備份</button>{loaded.payload.island&&<button onClick={()=>downloadBackup(loaded.payload.island,`cloudhaven-slot-${slot}.json`)}>下載空島備份</button>}</div>
    <label className={styles.check}><input disabled={busy} type="checkbox" checked={closed} onChange={e=>setClosed(e.target.checked)}/>我已關閉其他遊戲分頁，要將這份進度載入目前裝置的空白 Slot {slot}。</label>
    <button disabled={busy||!closed} onClick={()=>run(async()=>{await restoreEmptyDevice(loaded.payload,accountId);setMessage('已還原到這台裝置。現在可前往遊戲；其他 Slot 未更動。');})}>還原到這台裝置的空白 Slot</button><p>若這台裝置已有進度，這裡不會覆蓋。可下載單獨備份，使用原有的匯入功能自行確認取代。</p>
   </>}
  </section>
  {remote&&!remote.empty&&<details><summary>移除這個 Slot 的雲端副本</summary><p>只移除雲端所有版本；本機進度不受影響。請先下載備份。</p><button disabled={busy} onClick={()=>run(async()=>{if(!confirm(`永久刪除 Slot ${slot} 的所有雲端版本？本機進度不變。`))return;await call('/api/cloud-save',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({accountId,slot,revision:remote.revision,confirmDelete:true})});setLoaded(null);await refresh();setMessage('已移除這個 Slot 的雲端內容，本機進度未變動。');})}>刪除雲端副本</button></details>}
  <p role="status" aria-live="polite">{busy?'處理中，請勿關閉頁面。':message}</p>
  <nav className={styles.toolbar}><a href="/play">前往遊戲</a><a href="/account">返回帳號設定</a></nav>
 </div></main>;
}
