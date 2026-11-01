import {redirect} from 'next/navigation';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {DeviceAccountBoundary} from '@/modules/ParentAccess/DeviceAccountBoundary';
import {CloudSavePanel} from '@/modules/CloudSave/CloudSavePanel';
export const dynamic='force-dynamic';
export default async function CloudSavePage(){
 const access=await getParentAccess();
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/login');
 if(!access.active)redirect('/parents/game-access');
 return <DeviceAccountBoundary userId={access.userId}><CloudSavePanel accountId={access.userId}/></DeviceAccountBoundary>;
}
