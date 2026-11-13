import Link from "next/link";
import {redirect} from 'next/navigation';
import {getParentAccess} from './server';
import {ParentScreen,ParentForm,ParentEmail,ParentPassword,ParentConsent,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from './ParentForm';
import styles from './ParentForm.module.css';

type Props={searchParams:ParentSearchParams};

export async function PlayerLogin({searchParams}:Props){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen audience="player" title="玩家登入" intro="目前請使用家長驗證過的信箱登入。首次註冊與密碼協助請由家長操作。" message={params.message}>
  {!access.configured?<ServiceNotReady/>:<ParentForm action="login" next={params.next}><ParentEmail/><ParentPassword/><ParentSubmit>登入遊戲</ParentSubmit></ParentForm>}
  <ParentLinks><Link prefetch={false} href="/signup">註冊（家長協助）</Link><Link prefetch={false} href="/forgot-password">忘記密碼</Link><Link prefetch={false} href="/">返回首頁</Link></ParentLinks>
 </ParentScreen>;
}

export async function ParentSignup({searchParams}:Props){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="建立家長帳號" intro="請使用成年家長自己的電子郵件。註冊後必須先驗證信箱，再登入並兌換邀請；註冊本身不會開放遊戲。" message={params.message}><p>收到驗證信後，請在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結。</p>{!access.configured?<ServiceNotReady/>:<ParentForm action="signup" next={params.next}><ParentEmail/><ParentPassword fresh/><ParentConsent/><ParentSubmit>建立帳號並寄送驗證信</ParentSubmit></ParentForm>}<ParentLinks><Link prefetch={false} href="/login">已有帳號，前往登入</Link><Link prefetch={false} href="/parents/check-email">查看郵件驗證說明</Link><Link prefetch={false} href="/">返回首頁</Link></ParentLinks></ParentScreen>;
}

export async function ParentRecover({searchParams}:Props){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="家長密碼協助" intro="輸入家長電子郵件。如果這個信箱可以使用此功能，我們會寄出下一步說明；畫面不會透露帳號是否存在。" message={params.message}><p>請在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結，才能安全繼續設定密碼。</p>{!access.configured?<ServiceNotReady/>:<ParentForm action="recover" next={params.next}><ParentEmail/><ParentSubmit>寄送密碼協助</ParentSubmit></ParentForm>}<ParentLinks><Link prefetch={false} href="/login">返回家長登入</Link><Link prefetch={false} href="/">返回首頁</Link></ParentLinks></ParentScreen>;
}

export async function ParentAccount({searchParams}:Props){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 // Account assistance must remain usable by an inactive/revoked user and by a
 // different device owner. It never mounts the game or reads local progress.
 if(access.configured&&!access.userId)redirect('/login?next=%2Faccount');
 return <ParentScreen title="帳號設定" intro="管理登入與遊戲資格。" message={params.message}>
  {!access.configured?<ServiceNotReady/>:access.active?<><p>家長信箱已驗證，邀請資格已開通。</p><div className={styles.actions}><a className={styles.button} href={'/parents/device?next='+encodeURIComponent(params.next==='/account'?'/play':params.next)}>確認裝置並繼續遊戲</a></div></>:<><p>{access.status==='unavailable'?'目前無法確認資格，遊戲仍保持關閉。請稍後再試。':'已登入，尚需完成信箱驗證與邀請兌換。'}</p><ParentLinks><Link prefetch={false} href="/parents/invite">兌換邀請</Link><Link prefetch={false} href="/login">重新登入</Link></ParentLinks></>}
  {access.userId&&<><ParentLinks><Link prefetch={false} href="/forgot-password">密碼協助</Link><Link prefetch={false} href="/">返回首頁</Link></ParentLinks><ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm></>}
  {access.userId&&!access.active&&<ParentLinks><Link prefetch={false} href="/parents/game-access">啟用已核准的遊戲資格</Link></ParentLinks>}
  {access.active&&<details><summary>舊版備份與還原</summary><p>新版線上存檔會自動保存；以下工具只用來管理舊版進度。</p><ParentLinks><Link prefetch={false} href="/parents/cloud-save">開啟舊版備份工具</Link></ParentLinks></details>}
 </ParentScreen>;
}
