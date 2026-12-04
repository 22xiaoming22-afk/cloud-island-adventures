import {ReviewedGameLayout} from '@/modules/Adventure/ReviewedGameCopy';
import {SpeakingOnlyLayout} from '@/modules/ParentAccess/SpeakingOnlyLayout';

export default function SpeakingLayout({children}:{children:React.ReactNode}){
 return <SpeakingOnlyLayout coinMission><ReviewedGameLayout>{children}</ReviewedGameLayout></SpeakingOnlyLayout>;
}
