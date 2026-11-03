import 'server-only';
import {SaveWarning} from '@/modules/Save/SaveWarning';
import {DeviceAccountBoundary} from './DeviceAccountBoundary';
import {requireParentGameAccess} from './entry';
import {CloudSyncBoundary} from '@/modules/CloudSave/CloudSyncBoundary';
import {ProgressModeBoundary} from '@/modules/ServerProgress/ProgressModeBoundary';
import {serverProgressEnabled} from '@/modules/ServerProgress/policy';

/** Only game entrances own the local-data boundary, never parent account pages. */
export async function ParentGameBoundary({children,returnTo='/play'}:{children:React.ReactNode;returnTo?:string}){
  const verifiedParentId=await requireParentGameAccess(returnTo);
  if(!verifiedParentId)return <>{children}<SaveWarning/></>;
  if(serverProgressEnabled())return <DeviceAccountBoundary userId={verifiedParentId}><ProgressModeBoundary accountId={verifiedParentId}>{children}</ProgressModeBoundary></DeviceAccountBoundary>;
  return <DeviceAccountBoundary userId={verifiedParentId}><CloudSyncBoundary accountId={verifiedParentId}>{children}<SaveWarning/></CloudSyncBoundary></DeviceAccountBoundary>;
}
