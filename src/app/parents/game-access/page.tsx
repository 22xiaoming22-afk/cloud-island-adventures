import {redirect} from 'next/navigation';
import {createParentServerClient,getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentSubmit,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import {ParentAuthSignal} from '@/modules/ParentAccess/ParentAuthSignal';
import {GAME_ACTIVATION_POLICY} from '@/modules/CloudSave/constants';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export const dynamic='force-dynamic';
export default async function GameAccess({searchParams}:{searchParams:ParentSearchParams}){
 const {next,message}=await parentPageParams(searchParams);
 const client=await createParentServerClient(),access=await getParentAccess(client);
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/login?next='+encodeURIComponent(next));
 if(access.active)redirect(next);
 const result=client&&access.status==='inactive'?await client.rpc('game_admission',{accept:false,policy:''}):null;
 const eligible=!result?.error&&result?.data?.eligible===true;
 return <ParentScreen title="啟用遊戲" message={message}>
  {eligible?<><p>家長信箱已驗證。請確認以下聲明，即可開始遊戲。</p><form method="post" action="/parents/activate" className={styles.form}>
   <ParentAuthSignal/><input type="hidden" name="next" value={next}/><input type="hidden" name="policy" value={GAME_ACTIVATION_POLICY}/>
   <label className={styles.check}><input type="checkbox" name="consent" value="on" required/><span>我是成年家長或監護人，同意啟用此帳號的遊戲資格。使用新版線上存檔時，遊戲進度與人物暱稱會儲存在帳號中；仍使用舊版存檔時，舊的本機進度不會因啟用資格而自動搬移。</span></label>
   <ParentSubmit>確認並啟用遊戲</ParentSubmit></form></>:<p role="status">{access.status==='unverified'?'請先完成家長信箱驗證。':result?.data?.reason==='revoked'?'這個帳號目前無法啟用遊戲。':'目前無法確認帳號狀態，請重新登入或稍後再試。'}</p>}
  <nav className={styles.links}><a href="/account">返回帳號設定</a><a href={'/login?next='+encodeURIComponent(next)}>重新登入</a></nav>
 </ParentScreen>;
}
