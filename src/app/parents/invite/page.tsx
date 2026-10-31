import {redirect} from 'next/navigation';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentConsent,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentInvite({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 if(access.configured&&!access.userId)redirect('/parents/login?next='+encodeURIComponent(params.next));
 return <ParentScreen title="兌換家長邀請" intro="登入不等於取得遊戲使用權。請閱讀本機資料說明，再兌換提供給您的邀請碼。" message={params.message}>{!access.configured?<ServiceNotReady/>:access.active?<><p>這個家長帳號已有遊戲使用權。</p><a className={styles.button} href={'/parents/device?next='+encodeURIComponent(params.next)}>確認這個裝置</a></>:<ParentForm action="redeem" next={params.next}><label className={styles.field}>邀請碼<input type="text" name="invite_code" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={160} required/></label><ParentConsent/><ParentSubmit>兌換邀請</ParentSubmit></ParentForm>}<ParentLinks><a href="/parents">家長入口</a></ParentLinks><ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm></ParentScreen>;
}
