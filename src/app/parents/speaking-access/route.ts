import {NextRequest,NextResponse} from 'next/server';
import {speakingRequestContext} from '@/modules/ParentAccess/speakingAccess';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET(request:NextRequest){
 const context=await speakingRequestContext(request,undefined,true);
 return context.finish(NextResponse.json({allowed:context.allowed}));
}
