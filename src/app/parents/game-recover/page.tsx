import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import {gameAccountConfig} from '@/modules/ParentAccess/gameAccounts';
import {ParentScreen,ParentSubmit,ParentLinks,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import {GameAccountForm,GameAccountUsername,GameAccountSetupNotice,GameAccountIsolationNotice,gameAccountPageParams} from '@/modules/ParentAccess/GameAccountForm';

export default async function GameRecover({searchParams}:{searchParams:ParentSearchParams}){
 const ready=parentConfig(process.env).configured&&gameAccountConfig().configured;
 const params=await gameAccountPageParams(searchParams);
 return <ParentScreen title="遊戲密碼協助" intro="請由家長輸入 nicolas 或 GM。如果這組帳號可以使用此功能，我們會寄出下一步說明到對應的家長信箱；畫面不會透露帳號是否存在。" message={params.message}>
  <p>請家長在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結，再親自設定新密碼。不要把密碼或驗證連結貼到聊天。</p>
  {ready?<GameAccountForm action="recover" next={params.next}><GameAccountUsername/><ParentSubmit>寄送密碼協助</ParentSubmit></GameAccountForm>:<GameAccountSetupNotice/>}
  <ParentLinks><a href="/parents/game-login">返回遊戲帳號登入</a><a href="/parents/login">改用家長信箱登入</a></ParentLinks>
  <GameAccountIsolationNotice/>
 </ParentScreen>;
}
