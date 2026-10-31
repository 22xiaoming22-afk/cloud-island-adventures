import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentSubmit,ParentLinks,parentPageParams,type ParentSearchParams,ServiceNotReady} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentHome({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="家長中心" intro="管理登入與邀請資格。孩子的三個存檔及 Parent Test 仍保留在這個瀏覽器。" message={params.message}>
  {!access.configured?<ServiceNotReady/>:access.active?<><p>家長信箱已驗證，邀請資格已開通。</p><div className={styles.actions}><a className={styles.button} href={'/parents/device?next='+encodeURIComponent(params.next)}>確認裝置並繼續遊戲</a></div></>:access.userId?<><p>{access.status==='unavailable'?'目前無法確認資格，遊戲仍保持關閉。請稍後再試。':'已登入，尚需完成信箱驗證與邀請兌換。'}</p><ParentLinks><a href="/parents/invite">兌換邀請</a><a href="/parents/login">重新登入</a></ParentLinks></>:<ParentLinks><a href="/parents/login">家長登入</a><a href="/parents/signup">建立家長帳號</a><a href="/parents/recover">密碼協助</a></ParentLinks>}
  {access.userId&&<ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm>}
  <ParentLinks><a href="/parents/game-login">遊戲帳號登入（nicolas／GM）</a></ParentLinks>
  <p>帳號不會自動上傳或同步孩子進度、暱稱、學習紀錄、逐字稿或錄音。換裝置接續玩仍需另做雲端存檔功能。</p>
 </ParentScreen>;
}
