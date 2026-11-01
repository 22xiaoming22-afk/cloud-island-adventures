import {redirect} from 'next/navigation';
import {createParentServerClient,getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentSubmit} from '@/modules/ParentAccess/ParentForm';
import {ParentAuthSignal} from '@/modules/ParentAccess/ParentAuthSignal';
import {GAME_ACTIVATION_POLICY} from '@/modules/CloudSave/constants';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export const dynamic='force-dynamic';
export default async function GameAccess(){
 const client=await createParentServerClient(),access=await getParentAccess(client);
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/login');
 if(access.active)redirect('/parents/cloud-save');
 const result=client&&access.status==='inactive'?await client.rpc('game_admission',{accept:false,policy:''}):null;
 const eligible=!result?.error&&result?.data?.eligible===true;
 return <ParentScreen title="啟用遊戲資格" intro="這個入口只認已驗證的帳號身分，不以人物暱稱授權。">
  {eligible?<><p>這個帳號已獲准加入測試。請由家長閱讀並確認：</p><form method="post" action="/parents/activate" className={styles.form}>
   <ParentAuthSignal/><input type="hidden" name="policy" value={GAME_ACTIVATION_POLICY}/>
   <label className={styles.check}><input type="checkbox" name="consent" value="on" required/><span>我是成年家長或監護人，同意啟用此帳號的遊戲資格。遊戲預設存於本機；只有另行選擇雲端儲存時，才會上傳該 Slot 的遊戲進度。兒童即時口說仍關閉。</span></label>
   <ParentSubmit>確認並啟用遊戲</ParentSubmit></form></>:<p role="status">這個帳號目前尚未取得直接啟用資格，或無法確認驗證狀態。原有邀請碼入口仍可使用。</p>}
  <nav className={styles.links}><a href="/account">返回帳號設定</a><a href="/parents/invite">使用邀請碼</a></nav>
 </ParentScreen>;
}
