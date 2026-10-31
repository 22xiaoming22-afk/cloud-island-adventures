import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentEmail,ParentPassword,ParentConsent,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
export default async function ParentSignup({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="建立家長帳號" intro="請使用成年家長自己的電子郵件。註冊後必須先驗證信箱，再登入並兌換邀請；註冊本身不會開放遊戲。" message={params.message}><p>收到驗證信後，請在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結。</p>{!access.configured?<ServiceNotReady/>:<ParentForm action="signup" next={params.next}><ParentEmail/><ParentPassword fresh/><ParentConsent/><ParentSubmit>建立帳號並寄送驗證信</ParentSubmit></ParentForm>}<ParentLinks><a href="/parents/login">已有帳號，前往登入</a><a href="/parents/check-email">查看郵件驗證說明</a></ParentLinks></ParentScreen>;
}
