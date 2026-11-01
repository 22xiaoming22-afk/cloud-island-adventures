import {OriginalAdventure} from '@/modules/Adventure/OriginalAdventure';
import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

export default function Room(){
 return <ParentGameBoundary returnTo="/room"><div lang="en" style={{display:'contents'}}><OriginalAdventure key="room" initialScreen="room"/></div></ParentGameBoundary>;
}
