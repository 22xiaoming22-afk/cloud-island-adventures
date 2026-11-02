import {notFound,redirect} from 'next/navigation';
import {createParentServerClient,getParentAccess} from '@/modules/ParentAccess/server';
import AdultSpeakingTrial from '@/modules/AdultTrial/AdultSpeakingTrial';
export const dynamic='force-dynamic';

export default async function AdultSpeakingPage(){
 const client=await createParentServerClient();
 if(!client)notFound();
 const who=await getParentAccess(client);
 if(who.status==='signed-out')redirect('/login?next=%2Fparents%2Fadult-speaking');
 if(!who.active)notFound();
 const status=await client.rpc('adult_speaking_trial',{op:'status'});
 if(status.error||!status.data||!['ready','active','closed'].includes(status.data.state))notFound();
 return <AdultSpeakingTrial available={Boolean(process.env.OPENAI_API_KEY)&&status.data.state!=='closed'}/>;
}
