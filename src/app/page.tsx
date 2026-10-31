import { OriginalAdventure } from "@/modules/Adventure/OriginalAdventure";
import {ParentGameBoundary} from '@/modules/ParentAccess/ParentGameBoundary';

export default function Home() {
  return <ParentGameBoundary returnTo="/"><OriginalAdventure /></ParentGameBoundary>;
}
