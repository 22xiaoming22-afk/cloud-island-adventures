import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentForm,ParentEmail,ParentPassword,ParentSubmit,ParentLinks,ServiceNotReady,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';

export default async function PlayerLogin({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 return <ParentScreen audience="player" title="玩家登入" intro="目前請使用家長驗證過的信箱登入。首次註冊與密碼協助請由家長操作。" message={params.message}>
  {!access.configured?<ServiceNotReady/>:<ParentForm action="login" next={params.next}><ParentEmail/><ParentPassword/><ParentSubmit>登入遊戲</ParentSubmit></ParentForm>}
  <ParentLinks><a href="/parents/signup">註冊（家長協助）</a><a href="/parents/recover">忘記密碼</a><a href="/parents">家長中心</a></ParentLinks>
 </ParentScreen>;
}
