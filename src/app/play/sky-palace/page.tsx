import {OriginalAdventure} from '@/modules/Adventure/OriginalAdventure';
import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

export default function Palace(){
 return <ParentGameBoundary returnTo="/play/sky-palace"><div lang="en" style={{display:'contents'}}><OriginalAdventure initialScreen="cultivation"/></div></ParentGameBoundary>;
}
