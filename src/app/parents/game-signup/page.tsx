import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import {gameAccountConfig} from '@/modules/ParentAccess/gameAccounts';
import {ParentScreen,ParentPassword,ParentConsent,ParentSubmit,ParentLinks,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import {GameAccountForm,GameAccountUsername,GameAccountSetupNotice,GameAccountIsolationNotice,gameAccountPageParams} from '@/modules/ParentAccess/GameAccountForm';

export default async function GameSignup({searchParams}:{searchParams:ParentSearchParams}){
 const ready=parentConfig(process.env).configured&&gameAccountConfig().configured;
 const params=await gameAccountPageParams(searchParams);
 return <ParentScreen title="家長設定遊戲帳號" intro="請由成年家長親自操作，分別替 nicolas 與 GM 設定不同的密碼。驗證信會寄到家長在伺服器設定的對應信箱，孩子不需要自己的信箱。" message={params.message}>
  <p>請在提出申請的同一台裝置、同一個瀏覽器使用者設定檔中開啟最新的郵件連結。nicolas 與 GM 請各自在自己的瀏覽器設定檔提出申請及完成驗證。</p>
  {ready?<GameAccountForm action="signup" next={params.next}><GameAccountUsername/><ParentPassword fresh/><ParentConsent/><ParentSubmit>設定密碼並寄送驗證信</ParentSubmit></GameAccountForm>:<GameAccountSetupNotice/>}
  <p>送出不代表已取得遊戲資格。請先完成信箱驗證，再登入並兌換有效邀請；這個步驟也不會啟用尚未開放的兒童即時語音。</p>
  <ParentLinks><a href="/parents/game-login">返回遊戲帳號登入</a><a href="/parents/check-email">查看郵件驗證說明</a></ParentLinks>
  <GameAccountIsolationNotice/>
 </ParentScreen>;
}
