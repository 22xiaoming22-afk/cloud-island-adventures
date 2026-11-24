import type {ReactNode} from 'react';
import {safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import styles from './ParentForm.module.css';
import {LoginWait} from './LoginWait';
import {ParentAuthSignal} from './ParentAuthSignal';

export type ParentSearchParams=Promise<Record<string,string|string[]|undefined>>;
const messages:Record<string,string>={
 invalid_credentials:'登入未完成，請確認家長電子郵件與密碼後再試。',
 auth_failed:'登入未完成，請確認家長電子郵件與密碼後再試。',
 login_failed:'登入未完成，請確認帳號或家長信箱與密碼後再試。',
 invalid_username:'帳號需為 2 至 24 個英文字母、數字或底線，並以英文字母開頭。請改用其他名稱，不要填寫孩子真名。',
 username_saved:'登入帳號已設定。之後可使用這個帳號與原本的密碼登入。',
 username_taken:'這個帳號目前無法使用，請換一個名稱。',
 username_unavailable:'帳號名稱服務暫時無法使用；原有家長信箱登入仍可使用。請稍後再試。',
 signup_failed:'目前無法完成註冊，請稍後再試，或使用登入與密碼協助。',
 check_email:'請查看家長信箱，完成郵件驗證後再登入。',
 email_sent:'如果這個信箱可以使用此功能，我們會寄出下一步說明。',
 recovery_sent:'如果這個信箱可以使用此功能，我們會寄出下一步說明。',
 password_updated:'家長密碼已更新，請重新登入。',
 reset_failed:'密碼未更新。請重新申請密碼協助，再使用最新的郵件連結。',
 invalid_password:'請確認密碼長度。登入需 8 至 128 個字元；設定新密碼需 12 至 128 個字元。',
 invalid_request:'這次操作未完成，請重新操作。',
 session_expired:'登入已逾時，請重新登入。',
 verification_required:'請先完成家長信箱驗證，再登入。',
 email_unconfirmed:'請先完成家長信箱驗證，再登入。',
 invite_required:'登入後仍需兌換有效邀請，才能進入遊戲。',
 invalid_invite:'邀請未兌換，請確認邀請碼或向提供者詢問。',
 invalid_code:'邀請未兌換，請確認邀請碼或向提供者詢問。',
 invite_invalid:'邀請未兌換，請確認邀請碼或向提供者詢問。',
 invite_expired:'邀請未兌換，請向提供者確認目前可用的邀請。',
 invite_used:'邀請未兌換，請向提供者確認目前可用的邀請。',
 consent_required:'請先閱讀並勾選家長聲明。',
 rate_limited:'操作較頻繁，請稍候再試。',
 not_configured:'家長帳號服務尚未連接，暫時無法登入。',
 service_unavailable:'服務暫時無法使用，請稍後再試。',
 unavailable:'服務暫時無法使用，請稍後再試。',
 signed_out:'已登出。這個瀏覽器的本機進度沒有被刪除。',
 logged_out:'已登出。這個瀏覽器的本機進度沒有被刪除。',
};

export function parentNoticeCode(query:Record<string,string|string[]|undefined>){
 const field=typeof query.error==='string'?'error':typeof query.status==='string'?'status':null;
 const code=field?query[field]:undefined;
 return field&&typeof code==='string'&&Object.prototype.hasOwnProperty.call(messages,code)?{field,code}:null;
}

export async function parentPageParams(searchParams:ParentSearchParams){
 const query=await searchParams;
 const rawStatus=typeof query.error==='string'?query.error:typeof query.status==='string'?query.status:'';
 return {next:safeReturnPath(typeof query.next==='string'?query.next:undefined),message:rawStatus?(Object.prototype.hasOwnProperty.call(messages,rawStatus)?messages[rawStatus]:'這次操作未完成，請重新操作或稍後再試。'):''};
}

export function ParentScreen({title,intro,message,children,audience='parent'}:{title:string;intro?:string;message?:string;children:ReactNode;audience?:'parent'|'player'}){
  const insights=process.env.SKYSPRIG_OPERATOR_ENABLED==='1'&&process.env.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED==='1';
  return <main className={styles.shell} lang="zh-Hant"><section className={styles.card}><p className={styles.brand}>SKYSPRIG · {audience==='player'?'玩家入口':'家長入口'}</p><h1>{title}</h1>{intro&&<p>{intro}</p>}{message&&<p className={styles.notice} role="status">{message}</p>}{children}<p className={styles.privacy}>只填寫家長資料，不需要孩子的真名、生日或電子郵件。進度會先保存在本機；另行啟用自動雲端存檔後才同步到帳號，口說歷程不會上傳。兒童即時語音尚未開放。{insights&&' 為改善遊戲，系統會按帳號與日期記錄關卡里程碑及連線問題，供管理員查看彙總，不記錄逐筆答案或錄音。'}</p></section></main>;
}

export function ParentForm({action,next='/play',children}:{action:'login'|'signup'|'recover'|'reset-password'|'redeem'|'logout'|'claim-username';next?:string;children:ReactNode}){
 return <form action="/parents/actions" method="post" className={styles.form}><ParentAuthSignal/>{action==='login'&&<LoginWait/>}<input type="hidden" name="action" value={action}/><input type="hidden" name="next" value={safeReturnPath(next)}/>{children}</form>;
}

export function ParentEmail(){return <label className={styles.field}>家長電子郵件<input name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required/></label>;}
export function PlayerIdentifier(){return <label className={styles.field}>帳號名稱或家長電子郵件<input name="identifier" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required/><small>已有帳號可直接登入；原有家長信箱也能繼續使用。</small></label>;}
export function PlayerUsername(){return <label className={styles.field}>設定登入帳號<input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={2} maxLength={24} pattern="[A-Za-z][A-Za-z0-9_]{1,23}" required/><small>2 至 24 個英文字母、數字或底線，以英文字母開頭，不分大小寫。設定後不能自行更改；不要使用孩子真名或生日。</small></label>;}
export function UsernameConsent(){return <label className={styles.check}><input type="checkbox" name="consent" value="on" required/><span>我是成年家長或監護人，同意將這個登入帳號與已驗證的家長帳號連結，保存於伺服器供登入及安全防護。這不是人物暱稱，不會上傳孩子的遊戲進度或錄音。</span></label>;}
export function ParentPassword({fresh=false}:{fresh?:boolean}){return <label className={styles.field}>{fresh?'設定登入密碼':'登入密碼'}<input name="password" type="password" autoComplete={fresh?'new-password':'current-password'} minLength={fresh?12:8} maxLength={128} required/>{fresh&&<small>使用 12 至 128 個字元。請勿使用孩子的名字或生日。</small>}</label>;}
export function ParentConsent(){return <label className={styles.check}><input type="checkbox" name="consent" value="on" required/><span>我聲明自己是成年家長或監護人；我理解遊戲進度先留在這個瀏覽器，只有另行啟用雲端存檔後才同步到帳號，且兒童即時語音尚未開放。這項聲明不代表服務已完成法律或兒童資料合規審查。</span></label>;}
export function ParentSubmit({children,disabled=false}:{children:ReactNode;disabled?:boolean}){return <button className={styles.button} type="submit" disabled={disabled}>{children}</button>;}
export function ParentLinks({children}:{children:ReactNode}){return <nav className={styles.links} aria-label="帳號功能連結">{children}</nav>;}
export function ServiceNotReady(){return <p className={styles.notice}>家長帳號服務尚未連接。請先由管理者完成服務設定；目前不需要填入任何帳號或測試金鑰。<br/><a href="/parents/setup">查看設定流程</a></p>;}
