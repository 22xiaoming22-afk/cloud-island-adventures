import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

// This parent layout covers every lab, including nested mission/speaking pages.
export default function LabsLayout({children}:{children:React.ReactNode}){
  return <ParentGameBoundary returnTo="/labs/mission-scene">{children}</ParentGameBoundary>;
}
