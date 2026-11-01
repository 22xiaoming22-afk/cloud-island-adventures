import {NextResponse} from 'next/server';
import {privateParentResponse} from '@/modules/ParentAccess/requests';

export const runtime='nodejs';
export const dynamic='force-dynamic';

/** Retired before reading credentials, creating Auth clients, or changing cookies. */
function retired(head=false){
 return privateParentResponse(head
  ?new NextResponse(null,{status:410})
  :NextResponse.json({error:'route_retired'},{status:410}));
}
export function GET(){return retired();}
export function HEAD(){return retired(true);}
export function POST(){return retired();}
