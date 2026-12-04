import {ReviewedGameLayout} from '@/modules/Adventure/ReviewedGameCopy';
import type {Metadata} from 'next';
import {SpeakingOnlyLayout} from '@/modules/ParentAccess/SpeakingOnlyLayout';
export const metadata:Metadata={title:'Cave Adventures · Spirit Rescue',description:'Help a cave spirit find a safe way home.'};
export default function CaveRescueLayout({children}:{children:React.ReactNode}){return <SpeakingOnlyLayout coinMission><ReviewedGameLayout>{children}</ReviewedGameLayout></SpeakingOnlyLayout>;}
