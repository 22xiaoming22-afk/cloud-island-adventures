import {notFound} from 'next/navigation';
import {IntegrationPreview} from '@/modules/ServerProgress/IntegrationPreview';
export const dynamic='force-dynamic';
export default function Page(){if(process.env.NODE_ENV!=='development')notFound();return <IntegrationPreview/>;}
