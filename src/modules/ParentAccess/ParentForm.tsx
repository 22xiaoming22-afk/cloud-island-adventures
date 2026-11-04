import type {ReactNode} from 'react';
import {safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import styles from './ParentForm.module.css';
import {ParentAuthSignal} from './ParentAuthSignal';
import {LoginWait} from './LoginWait';

export type ParentSearchParams=Promise<Record<string,string|string[]|undefined>>;
const messages:Record<string,string>={
 invalid_credentials:'登入未完成，請確認家長電子郵件與密碼後再試。',
 auth_failed:'登入未完成，請確認家長電子郵件與密碼後再試。',
 login_failed:'登入未完成，請確認家長電子郵件與密碼後再試。',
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
 return <main className={styles.shell} lang="zh-Hant"><section className={styles.card}><p className={styles.brand}>SKYSPRIG · {audience==='player'?'玩家入口':'家長入口'}</p><h1>{title}</h1>{intro&&<p>{intro}</p>}{message&&<p className={styles.notice} role="status">{message}</p>}{children}<p className={styles.privacy}>只填寫家長資料，不需要孩子的真名、生日或電子郵件。遊戲進度留在目前瀏覽器，不會自動備份到帳號。兒童即時語音尚未開放。</p></section></main>;
}

export function ParentForm({action,next='/play',children}:{action:'login'|'signup'|'recover'|'reset-password'|'redeem'|'logout';next?:string;children:ReactNode}){
 return <form action="/parents/actions" method="post" className={styles.form}><ParentAuthSignal/>{action==='login'&&<LoginWait/>}<input type="hidden" name="action" value={action}/><input type="hidden" name="next" value={safeReturnPath(next)}/>{children}</form>;
}

export function ParentEmail(){return <label className={styles.field}>家長電子郵件<input name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required/></label>;}
export function ParentPassword({fresh=false}:{fresh?:boolean}){return <label className={styles.field}>{fresh?'設定家長密碼':'家長密碼'}<input name="password" type="password" autoComplete={fresh?'new-password':'current-password'} minLength={fresh?12:8} maxLength={128} required/>{fresh&&<small>使用 12 至 128 個字元。請勿使用孩子的名字或生日。</small>}</label>;}
export function ParentConsent(){return <label className={styles.check}><input type="checkbox" name="consent" value="on" required/><span>我聲明自己是成年家長或監護人；我理解進度只留在這個瀏覽器，不會由帳號同步或備份，且兒童即時語音尚未開放。這項聲明不代表服務已完成法律或兒童資料合規審查。</span></label>;}
export function ParentSubmit({children,disabled=false}:{children:ReactNode;disabled?:boolean}){return <button className={styles.button} type="submit" disabled={disabled}>{children}</button>;}
export function ParentLinks({children}:{children:ReactNode}){return <nav className={styles.links} aria-label="帳號功能連結">{children}</nav>;}
export function ServiceNotReady(){return <p className={styles.notice}>家長帳號服務尚未連接。請先由管理者完成服務設定；目前不需要填入任何帳號或測試金鑰。<br/><a href="/parents/setup">查看設定流程</a></p>;}
