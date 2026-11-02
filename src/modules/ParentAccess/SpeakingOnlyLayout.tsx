import 'server-only';
import {requireSpeakingAccess} from './speakingAccess';

/** A direct bookmarked URL is denied independently of all client UI controls. */
export async function SpeakingOnlyLayout({children}:{children:React.ReactNode}){
 await requireSpeakingAccess();
 return <>{children}</>;
}
