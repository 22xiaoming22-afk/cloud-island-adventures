import 'server-only';
import {SaveWarning} from '@/modules/Save/SaveWarning';
import {DeviceAccountBoundary} from './DeviceAccountBoundary';
import {requireParentGameAccess} from './entry';

/** Only game entrances own the local-data boundary, never parent account pages. */
export async function ParentGameBoundary({children,returnTo='/play'}:{children:React.ReactNode;returnTo?:string}){
  const verifiedParentId=await requireParentGameAccess(returnTo);
  if(!verifiedParentId)return <>{children}<SaveWarning/></>;
  return <DeviceAccountBoundary userId={verifiedParentId}>{children}<SaveWarning/></DeviceAccountBoundary>;
}
