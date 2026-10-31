import 'server-only';
import type {ReactNode} from 'react';
import {safeReturnPath} from './policy.mjs';
import {parentPageParams,type ParentSearchParams} from './ParentForm';
import {ParentAuthSignal} from './ParentAuthSignal';
import styles from './ParentForm.module.css';

const gameMessages:Record<string,string>={
 invalid_credentials:'登入未完成，請確認遊戲帳號與密碼後再試。',
 auth_failed:'登入未完成，請確認遊戲帳號與密碼後再試。',
 login_failed:'登入未完成，請確認遊戲帳號與密碼後再試。',
 invalid_password:'請確認密碼長度。登入需 8 至 128 個字元；設定新密碼需 12 至 128 個字元。',
 not_configured:'遊戲帳號服務尚未設定完成，請家長協助。',
};

/** Only allowlisted status text is displayed; query values never become copy. */
export async function gameAccountPageParams(searchParams:ParentSearchParams){
 const query=await searchParams;
 const base=await parentPageParams(Promise.resolve(query));
 const code=typeof query.error==='string'?query.error:typeof query.status==='string'?query.status:'';
 return {...base,message:Object.prototype.hasOwnProperty.call(gameMessages,code)?gameMessages[code]:base.message};
}

export function GameAccountForm({action,next='/',children}:{action:'login'|'signup'|'recover';next?:string;children:ReactNode}){
 return <form action="/parents/game-actions" method="post" className={styles.form}><ParentAuthSignal/><input type="hidden" name="action" value={action}/><input type="hidden" name="next" value={safeReturnPath(next)}/>{children}</form>;
}

export function GameAccountUsername(){
 return <label className={styles.field}>遊戲帳號 / Username<input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={2} maxLength={32} required list="game-account-names" aria-describedby="game-account-name-help"/><datalist id="game-account-names"><option value="nicolas"/><option value="GM"/></datalist><small id="game-account-name-help">輸入 nicolas 或 GM。兩組帳號各有自己的密碼。</small></label>;
}

export function GameAccountSetupNotice(){
 return <p className={styles.notice} role="status">兩組遊戲帳號尚未完成服務設定。請家長先連接帳號服務，並設定兩個不同、能收驗證信的家長信箱地址。這裡不需要填寫孩子的信箱，也不要貼入任何金鑰或密碼。<br/><a href="/parents/setup">查看家長設定流程</a></p>;
}

export function GameAccountIsolationNotice(){
 return <details><summary style={{padding:'12px 0',cursor:'pointer'}}>給家長：兩組進度分開</summary><p>目前 nicolas 與 GM 必須使用不同的瀏覽器使用者設定檔。請勿在同一設定檔切換帳號後清除儲存空間；原有進度會保留，另一個帳號不能直接讀取。</p><p>nicolas 預計接續 Slot 1，GM 使用獨立測試進度。設定帳號不會自動匯入、上傳或同步任何存檔；GM 只是測試帳號，沒有管理員權限。</p></details>;
}
