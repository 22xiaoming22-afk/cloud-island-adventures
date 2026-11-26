import {redirect} from 'next/navigation';
import {safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import type {ParentSearchParams} from '@/modules/ParentAccess/ParentForm';

export default async function LegacyInvite({searchParams}:{searchParams:ParentSearchParams}){
 const {next}=await searchParams;
 redirect('/parents/game-access?next='+encodeURIComponent(safeReturnPath(next)));
}
