import {notFound} from 'next/navigation';
import {TransactionPreview} from '@/modules/ServerProgress/TransactionPreview';
export const dynamic='force-dynamic';
export default function TransactionCheck(){
 if(process.env.NODE_ENV!=='development')notFound();
 return <TransactionPreview/>;
}
