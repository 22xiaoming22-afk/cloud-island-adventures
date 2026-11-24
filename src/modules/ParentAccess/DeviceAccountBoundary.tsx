'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';
import {checkDeviceAccount,claimDeviceAccount,type DeviceStatus} from './devicePolicy.mjs';
import {createParentSessionLifecycle,type ParentSessionStatus} from './parentSession.mjs';
import {ParentScreen,ParentForm,ParentSubmit} from './ParentForm';
import {AdventureLoading} from '@/modules/UI/AdventureLoading';
import styles from './ParentForm.module.css';

type Result={userId:string;status:DeviceStatus|ParentSessionStatus};
function signalGameSession(status:Result['status']){
 document.documentElement.dataset.parentSessionPaused=String(status!=='allowed');
 document.dispatchEvent(new CustomEvent('parent-session-state',{detail:{paused:status!=='allowed',status}}));
}
export function DeviceAccountBoundary({userId,serverAccount=false,children}:{userId:string;serverAccount?:boolean;children:ReactNode}){
 const [result,setResult]=useState<Result>({userId:'',status:'checking'});
 const [confirmed,setConfirmed]=useState(false);
 const [started,setStarted]=useState('');
 const sessionAllowed=useRef(false);
 const status=result.userId===userId?result.status:'checking';
 useEffect(()=>{
  let live=true;
  const update=(next:Result)=>{signalGameSession(next.status);setResult(next);};
  const lifecycle=createParentSessionLifecycle({userId,recoverGame:['/play','/play/sky-palace','/room','/labs/cloudhaven-link'].includes(window.location.pathname.replace(/\/$/,'')),serverAccount,onState(next,reason){
   if(!live)return;sessionAllowed.current=next==='allowed';
   if(next!=='allowed'){update({userId,status:reason==='auth-change'?'auth-change':next});return;}
   if(serverAccount){update({userId,status:'allowed'});setStarted(userId);return;}
   try{const device=checkDeviceAccount(window.localStorage,userId);update({userId,...device});if(device.status==='allowed')setStarted(userId);}catch{update({userId,status:'storage-unavailable'});}
  }});
  return()=>{live=false;sessionAllowed.current=false;lifecycle.destroy();delete document.documentElement.dataset.parentSessionPaused;};
 },[userId,serverAccount]);
 const claim=()=>{if(!confirmed||!sessionAllowed.current)return;try{const device=claimDeviceAccount(window.localStorage,userId);signalGameSession(device.status);setResult({userId,...device});if(device.status==='allowed')setStarted(userId);}catch{signalGameSession('storage-unavailable');setResult({userId,status:'storage-unavailable'});}};
 const sessionBlocked=['auth-change','signed-out','replaced','inactive','different-user','unavailable'].includes(status);
 // Keep the last game frame visible during an ordinary focus recheck. Input
 // remains inert until the same account is verified; failures still hide it.
 // The initial game is never mounted before both Auth and device checks pass.
 const waiting=status==='checking'||status==='suspended';
 const showGame=started===userId&&(status==='allowed'||waiting);
 return <>{started===userId&&status!=='replaced'&&<div hidden={!showGame} inert={status!=='allowed'} style={{display:showGame?'contents':'none'}}>{children}</div>}{waiting&&started!==userId&&<AdventureLoading step="device"/>}{status==='checking'&&started===userId&&<div className={styles.resumeStatus}><AdventureLoading step="device" inline/></div>}{!waiting&&status!=='allowed'&&<ParentScreen title={status==='claim-required'?'確認這個瀏覽器的進度':status==='different-owner'||status==='different-user'?'請使用原本的家長登入':sessionBlocked?'家長登入需要重新確認':'確認本機裝置'}>
  {sessionBlocked?<><p role="alert">{status==='replaced'?'這個帳號已在另一台裝置登入，這裡的遊戲已停止。若要換回這台，請重新登入。':status==='auth-change'?'另一個頁面正在進行家長帳號操作。為避免混用進度，這個遊戲頁已暫時鎖定。':status==='different-user'?'目前登入的家長已改變，不能繼續使用原帳號的遊戲頁。':'目前無法確認原本的家長登入與邀請資格，遊戲暫時不能操作。'}</p><p>原有進度沒有被清除。請完成家長登入後重新載入，或回到家長中心確認。</p><div className={styles.actions}><button className={styles.secondary} type="button" onClick={()=>window.location.reload()}>重試登入確認</button><a className={styles.secondary} href="/account">家長中心</a></div></>:status==='claim-required'?<><p>這個瀏覽器已有舊進度，但還沒有家長歸屬標記。我們只確認資料是否存在，尚未讀取或搬移內容。</p><label className={styles.check}><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/><span>我確認這是自己家庭原本使用的瀏覽器，並要將這裡的本機進度認領至目前家長帳號。資料仍留在本機，不會上傳。</span></label><div className={styles.actions}><button className={styles.button} type="button" onClick={claim} disabled={!confirmed}>確認認領本機進度</button></div></>:status==='different-owner'?<><p role="alert">這個瀏覽器的本機進度已屬於另一個家長帳號。為避免讀到其他家庭資料，目前不載入遊戲。</p><p>請登出並重新登入原本的家長帳號，或為另一位家長使用獨立的瀏覽器使用者設定檔。原有進度沒有被刪除。</p></>:<><p role="alert">目前無法安全確認本機儲存空間，因此尚未載入遊戲。</p><p>請允許此網站使用本機儲存空間，或換用可保留資料的瀏覽器設定檔再試。不要清除瀏覽器資料，原有進度不會由帳號自動還原。</p><button className={styles.secondary} type="button" onClick={()=>window.location.reload()}>重新確認</button></>}
  <ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm>
 </ParentScreen>}</>;
}
