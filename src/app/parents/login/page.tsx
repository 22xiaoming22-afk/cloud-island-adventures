import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentEmail,ParentPassword,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
export default async function ParentLogin({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen title="家長登入" intro="使用家長帳號登入。完成信箱驗證與邀請兌換後，才可進入遊戲。" message={params.message}>{!access.configured?<ServiceNotReady/>:<ParentForm action="login" next={params.next}><ParentEmail/><ParentPassword/><ParentSubmit>登入</ParentSubmit></ParentForm>}<ParentLinks><a href="/parents/game-login">遊戲帳號登入（nicolas／GM）</a><a href="/parents/signup">建立家長帳號</a><a href="/parents/recover">忘記密碼</a><a href="/parents">家長入口</a></ParentLinks></ParentScreen>;
}
