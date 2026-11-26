import 'server-only';
import {notFound} from 'next/navigation';
import {speakingUserAllowed} from './speakingPolicy.mjs';
import {SaveWarning} from '@/modules/Save/SaveWarning';
import {DeviceAccountBoundary} from './DeviceAccountBoundary';
import {requireParentGameAccess} from './entry';
import {CloudSyncBoundary} from '@/modules/CloudSave/CloudSyncBoundary';
import {ProgressModeBoundary} from '@/modules/ServerProgress/ProgressModeBoundary';
import {serverProgressEnabled} from '@/modules/ServerProgress/policy';
import {ActivityScope} from '@/modules/Operations/ActivityPing';
import {InsightsProvider} from '@/modules/Operations/InsightsContext';
import {isSpeakingCoinPilot} from '@/modules/Operations/speakingCoins';

/** Only game entrances own the local-data boundary, never parent account pages. */
export async function ParentGameBoundary({children,returnTo='/play'}:{children:React.ReactNode;returnTo?:string}){
  const verifiedParentId=await requireParentGameAccess(returnTo);
  if(returnTo==='/play/sky-palace'&&!isSpeakingCoinPilot(verifiedParentId)&&!speakingUserAllowed(verifiedParentId,process.env.SPEAKING_ALLOWED_USER_IDS))notFound();
  if(!verifiedParentId)return <>{children}<SaveWarning/></>;
  const page=returnTo.split('?')[0];
  const area=page==='/play'?'lobby':page==='/room'?'room':page==='/play/sky-palace'?'speaking':null;
  const activityEnabled=process.env.SKYSPRIG_OPERATOR_ENABLED==='1'&&process.env.SKYSPRIG_ACTIVITY_ENABLED==='1';
  const game=(extra?:React.ReactNode)=><InsightsProvider enabled={process.env.SKYSPRIG_OPERATOR_ENABLED==='1'&&process.env.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED==='1'} lobby={area==='lobby'}><ActivityScope enabled={activityEnabled} area={area}>{children}{extra}</ActivityScope></InsightsProvider>;
  if(serverProgressEnabled())return <ProgressModeBoundary key={verifiedParentId} accountId={verifiedParentId}>{game()}</ProgressModeBoundary>;
  return <DeviceAccountBoundary userId={verifiedParentId}><CloudSyncBoundary accountId={verifiedParentId}>{game(<SaveWarning/>)}</CloudSyncBoundary></DeviceAccountBoundary>;
}
