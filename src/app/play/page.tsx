import {OriginalAdventure} from '@/modules/Adventure/OriginalAdventure';
import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

export default function Play(){
 return <ParentGameBoundary returnTo="/play"><div lang="en" style={{display:'contents'}}><OriginalAdventure key="play"/></div></ParentGameBoundary>;
}
