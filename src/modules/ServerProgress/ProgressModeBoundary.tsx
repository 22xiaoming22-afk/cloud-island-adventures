'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {CloudSyncBoundary} from '@/modules/CloudSave/CloudSyncBoundary';
import {SaveWarning} from '@/modules/Save/SaveWarning';
import {DeviceAccountBoundary} from '@/modules/ParentAccess/DeviceAccountBoundary';
import {readProgressMode} from './mode.mjs';
import {AdventureLoading} from '@/modules/UI/AdventureLoading';
const WorldAvailable=createContext(false);
export const useWorldAvailable=()=>useContext(WorldAvailable);
function EnterIsland(){
 useEffect(()=>{window.location.replace('/island/');},[]);
 return <AdventureLoading step="island"/>;
}

const OnlineAccount=createContext<string|null>(null);
export const useOnlineAccount=()=>useContext(OnlineAccount);

/** No child (including legacy save hooks) mounts before the account mode is known. */
export function ProgressModeBoundary({accountId,deviceEntry,children}:{accountId:string;deviceEntry?:ReactNode;children:ReactNode}){
 const pathname=usePathname();
 const [result,setResult]=useState<{accountId:string;mode:'online'|'legacy'|'preserved'|'world'|'failed'}|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  void readProgressMode(accountId,fetch,controller.signal).then(mode=>{if(!controller.signal.aborted)setResult({accountId,mode});}).catch(()=>{if(!controller.signal.aborted)setResult({accountId,mode:'failed'});});
  return()=>controller.abort();
 },[accountId]);
 const mode=result?.accountId===accountId?result.mode:null;
 if(!mode)return <AdventureLoading step="mode"/>;
 const serverAccount=mode==='online'||mode==='world';
 const guarded=(content:ReactNode)=><DeviceAccountBoundary key={accountId} userId={accountId} serverAccount={serverAccount}>{content}</DeviceAccountBoundary>;
 if(deviceEntry&&(serverAccount||mode==='preserved'||mode==='legacy'))return guarded(serverAccount?deviceEntry:children);
 if(mode==='world'&&pathname==='/labs/cloudhaven-link')return guarded(<EnterIsland/>);
 if(mode==='preserved')return guarded(<>{children}<SaveWarning/></>);
 if(mode==='legacy')return guarded(<CloudSyncBoundary accountId={accountId}>{children}<SaveWarning/></CloudSyncBoundary>);
 if(serverAccount&&(pathname==='/play'||pathname==='/room'||pathname==='/play/sky-palace'))return guarded(<WorldAvailable.Provider value={mode==='world'}><OnlineAccount.Provider value={accountId}>{children}</OnlineAccount.Provider></WorldAvailable.Provider>);
 return <main className="game-shell" lang="zh-Hant" aria-busy={!mode}><h1>{!mode?'正在確認存檔方式':mode==='failed'?'暫時無法確認雲端進度':'這個區域正在接入線上存檔'}</h1><p role={mode==='failed'?'alert':undefined}>{mode==='failed'?'未能取得這個帳號的存檔狀態。請確認網路連線後重試；你的進度沒有被重設。':mode==='online'?'這個測試帳號已改用伺服器進度。空島、洞穴與口說的交易接入尚未完成，因此不會開啟舊版流程或讓舊本機資料覆蓋雲端。':'確認完成前不載入本機存檔，也不建立空白進度。原有資料仍保留。'}</p>{mode==='failed'&&<button onClick={()=>location.reload()}>重試</button>}{mode==='online'&&<a href="/play">返回遊戲主選單</a>}</main>;
}
