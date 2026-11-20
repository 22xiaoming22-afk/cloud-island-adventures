export type IslandTaskPlaceId = 'bridge' | 'garden' | 'cub' | 'water' | 'shade' | 'home';

export type IslandTaskFriend = {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  readonly sheet?: string;
  readonly mapImage?: string;
  readonly idleFrame?: number;
};

// Fixed task givers are not rescued/owned followers. Keep their canonical
// identity separate from tasks, rewards and save progress. Portraits may be
// full scenes; map renderers use only a validated transparent sheet/mapImage.
export const ISLAND_TASK_FRIENDS: Readonly<Record<IslandTaskPlaceId, IslandTaskFriend>> = Object.freeze({
  bridge: Object.freeze({ id: 'island-stone-cub', name: 'Stone Cub', image: '/assets/cultivation/stone-cub.png', sheet: '/assets/cultivation/stone-cub-motion-v1.png' }),
  garden: Object.freeze({ id: 'island-leaf-deer', name: 'Leaf Deer', image: '/assets/cultivation/leaf-deer.png', sheet: '/assets/cultivation/leaf-deer-motion-v1.png' }),
  cub: Object.freeze({ id: 'island-moon-bunny', name: 'Moon Bunny', image: '/assets/cultivation/moon-bunny.png', sheet: '/assets/cultivation/moon-bunny-motion-v1.png' }),
  water: Object.freeze({ id: 'island-snow-lamb', name: 'Snow Lamb', image: '/assets/cultivation/snow-lamb.png', sheet: '/assets/cultivation/snow-lamb-motion-v1.png' }),
  shade: Object.freeze({ id: 'island-wind-crane', name: 'Wind Crane', image: '/assets/cultivation/wind-crane.png', sheet: '/assets/cultivation/wind-crane-walk-v1.webp', idleFrame: 1 }),
  home: Object.freeze({ id: 'island-peach-panda', name: 'Peach Panda', image: '/assets/cultivation/peach-panda.png', sheet: '/assets/cultivation/peach-panda-motion-v1.png' }),
});

export function islandTaskFriend(placeId: string): IslandTaskFriend | null {
  return Object.hasOwn(ISLAND_TASK_FRIENDS, placeId) ? ISLAND_TASK_FRIENDS[placeId as IslandTaskPlaceId] : null;
}
