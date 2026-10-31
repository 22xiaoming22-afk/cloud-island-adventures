import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentPassword,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
export default async function ParentResetPassword({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="重設家長密碼" intro="請從最新的密碼協助郵件開啟此頁。這裡只更新家長密碼，不修改孩子的本機進度。" message={params.message}>{!access.configured?<ServiceNotReady/>:<ParentForm action="reset-password" next={params.next}><ParentPassword fresh/><ParentSubmit>更新家長密碼</ParentSubmit></ParentForm>}<ParentLinks><a href="/parents/recover">重新申請密碼協助</a><a href="/parents/login">返回家長登入</a></ParentLinks></ParentScreen>;
}
