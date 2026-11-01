import 'server-only';
import {redirect} from 'next/navigation';
import {safeReturnPath} from './policy.mjs';
import {parentNoticeCode,type ParentSearchParams} from './ParentForm';

/** Old bookmarks carry only a safe return path and a known, non-private notice. */
export async function redirectLegacyAccount(searchParams:ParentSearchParams,target:'/login'|'/signup'|'/forgot-password'|'/account'){
 const query=await searchParams;
 const params=new URLSearchParams({next:safeReturnPath(typeof query.next==='string'?query.next:undefined)});
 const notice=parentNoticeCode(query);
 if(notice)params.set(notice.field,notice.code);
 redirect(target+'?'+params.toString());
}
