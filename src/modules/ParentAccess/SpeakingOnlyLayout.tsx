import 'server-only';
import {requireSpeakingAccess} from './speakingAccess';

/** A direct bookmarked URL is denied independently of all client UI controls. */
export async function SpeakingOnlyLayout({children,coinMission=false}:{children:React.ReactNode;coinMission?:boolean}){
 await requireSpeakingAccess(undefined,coinMission);
 return <>{children}</>;
}
