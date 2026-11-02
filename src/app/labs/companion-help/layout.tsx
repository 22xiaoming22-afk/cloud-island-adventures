import {SpeakingOnlyLayout} from '@/modules/ParentAccess/SpeakingOnlyLayout';

export default function SpeakingLayout({children}:{children:React.ReactNode}){
 return <SpeakingOnlyLayout>{children}</SpeakingOnlyLayout>;
}
