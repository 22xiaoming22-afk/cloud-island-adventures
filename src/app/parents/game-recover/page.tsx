import {redirect} from 'next/navigation';
import {safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import type {ParentSearchParams} from '@/modules/ParentAccess/ParentForm';

export const dynamic='force-dynamic';

/** Compatibility only: retired account pages never render a credential form. */
export default async function LegacyAccountPage({searchParams}:{searchParams:ParentSearchParams}){
 const query=await searchParams;
 const next=safeReturnPath(typeof query.next==='string'?query.next:undefined);
 redirect('/forgot-password?next='+encodeURIComponent(next));
}
