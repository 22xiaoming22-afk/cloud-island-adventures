import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentEmail,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
export default async function ParentRecover({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="家長密碼協助" intro="輸入家長電子郵件。如果這個信箱可以使用此功能，我們會寄出下一步說明；畫面不會透露帳號是否存在。" message={params.message}><p>請在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結，才能安全繼續設定密碼。</p>{!access.configured?<ServiceNotReady/>:<ParentForm action="recover" next={params.next}><ParentEmail/><ParentSubmit>寄送密碼協助</ParentSubmit></ParentForm>}<ParentLinks><a href="/parents/login">返回家長登入</a></ParentLinks></ParentScreen>;
}
