import { NEW_CAPES } from "./capeCollection";
import { TWENTY_BACKS } from "./twentyCollection";

export const BACK_ORNAMENTS = [
  ...TWENTY_BACKS,
  { id: "traveller-scroll", name: "Traveller Scroll", image: "/assets/room/accessories/traveller-scroll-v1.png", slot: "back" as const, cost: 3, description: "Carry a big scroll on your next quest." },
  { id: "jade-gourd-pack", name: "Jade Gourd Pack", image: "/assets/room/accessories/jade-gourd-pack-v1.png", slot: "back" as const, cost: 3, description: "A lucky gourd with ribbons and little bells." },
  { id: "lotus-back-ring", name: "Jade Lotus Fan", image: "/assets/room/accessories/lotus-back-ring-v1.png", slot: "back" as const, cost: 3, description: "Big jade petals bloom behind you." },
  { id: "paper-crane-wings", name: "Paper Crane Wings", image: "/assets/room/accessories/paper-crane-wings-v1.png", slot: "back" as const, cost: 3, description: "Folded paper wings for a sky adventure." },
  { id: "crescent-moon-lute", name: "Moon Lute", image: "/assets/room/accessories/crescent-moon-lute-v1.png", slot: "back" as const, cost: 3, description: "Carry a moon-shaped lute on your back." },
  { id: "little-dragon-kite", name: "Dragon Kite", image: "/assets/room/accessories/little-dragon-kite-v1.png", slot: "back" as const, cost: 3, description: "A friendly dragon kite with curling tails." },
  { id: "herbalist-basket", name: "Herb Basket", image: "/assets/room/accessories/herbalist-basket-v1.png", slot: "back" as const, cost: 3, description: "A little basket for leaves and flowers." },
  { id: "comet-ribbon-mantle", name: "Comet Ribbons", image: "/assets/room/accessories/comet-ribbon-mantle-v1.png", slot: "back" as const, cost: 3, description: "Two long starry ribbons curl behind you." },
];

// Shared by the live room and fitting lab; each silhouette has its own fit.
export function backEquipmentClass(id: string) {
  if (TWENTY_BACKS.some(item => item.id === id)) return `storybook-gear--${id} storybook-gear--twenty-back`;
  if (BACK_ORNAMENTS.some(item => item.id === id)) return `storybook-gear--${id}`;
  return id.endsWith("silk-cape") || NEW_CAPES.some(item => item.id === id) ? "storybook-gear--silk-cape" : "";
}
