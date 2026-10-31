import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import {gameAccountConfig} from '@/modules/ParentAccess/gameAccounts';
import {ParentScreen,ParentPassword,ParentSubmit,ParentLinks,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import {GameAccountForm,GameAccountUsername,GameAccountSetupNotice,GameAccountIsolationNotice,gameAccountPageParams} from '@/modules/ParentAccess/GameAccountForm';

export default async function GameLogin({searchParams}:{searchParams:ParentSearchParams}){
 const ready=parentConfig(process.env).configured&&gameAccountConfig().configured;
 const params=await gameAccountPageParams(searchParams);
 return <ParentScreen title="遊戲帳號登入" intro="輸入 nicolas 或 GM，再輸入家長為這組帳號設定的密碼。完成信箱驗證與邀請兌換後，才可進入遊戲。" message={params.message}>
  {ready?<GameAccountForm action="login" next={params.next}><GameAccountUsername/><ParentPassword/><ParentSubmit>登入遊戲</ParentSubmit></GameAccountForm>:<GameAccountSetupNotice/>}
  <ParentLinks><a href="/parents/game-signup">家長設定遊戲帳號</a><a href="/parents/game-recover">忘記遊戲密碼</a><a href="/parents/login">改用家長信箱登入</a></ParentLinks>
  <GameAccountIsolationNotice/>
 </ParentScreen>;
}
