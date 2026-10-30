import poses from './staticStorySpirit.generated.json';

export type StorySpiritCharacter = { name: string; image: string };
type Rect = { x: number; y: number; w: number; h: number };
export type StaticStorySpiritSource = StorySpiritCharacter & {
  source: string;
  frame: number;
  region: Rect;
  bounds: Rect;
  registered: boolean;
  sourceWidth: number;
  sourceHeight: number;
};

/** Explicit same-identity Cultivation sources. Never guess a pet from its name,
 * reuse a Room alternate design, or paste a scenic portrait over a story. */
export const STATIC_STORY_SPIRIT_SOURCES: readonly StaticStorySpiritSource[] = poses.entries;
const sources = new Map(STATIC_STORY_SPIRIT_SOURCES.map(pose => [pose.name, pose]));
export function staticStorySpiritSource(character: StorySpiritCharacter): StaticStorySpiritSource | null {
  const pose = sources.get(character.name);
  return pose && pose.image === character.image && pose.source.startsWith('/assets/cultivation/')
    ? pose : null;
}

