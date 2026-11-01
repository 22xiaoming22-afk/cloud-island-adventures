import {redirectLegacyAccount} from '@/modules/ParentAccess/legacyPage';
import type {ParentSearchParams} from '@/modules/ParentAccess/ParentForm';

export default async function LegacyAccountPage({searchParams}:{searchParams:ParentSearchParams}){
 return redirectLegacyAccount(searchParams,'/forgot-password');
}
