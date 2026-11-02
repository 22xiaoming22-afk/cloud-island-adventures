import {OriginalAdventure} from '@/modules/Adventure/OriginalAdventure';
import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

export default async function Play({searchParams}:{searchParams:Promise<{practice?:string|string[]}>}){
 // Only the non-microphone lesson can be deep-linked; a URL never grants voice.
 const phrases=(await searchParams)?.practice==='phrases';
 return <ParentGameBoundary returnTo="/play"><div lang="en" style={{display:'contents'}}><OriginalAdventure key={phrases?'phrases':'play'} initialScreen={phrases?'phrases':'home'}/></div></ParentGameBoundary>;
}
