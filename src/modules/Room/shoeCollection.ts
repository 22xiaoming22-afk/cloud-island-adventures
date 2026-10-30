// Independent footwear atlases share the six existing ankle/stride anchors.
import { TWENTY_SHOES } from "./twentyCollection";
import { createLazyArtwork } from "./lazyArtwork";
export const NEW_SHOES = [
  ...TWENTY_SHOES,
  { id: "cloud-slippers", name: "Curled Cloud Slippers", cost: 2, description: "Soft slippers with cheerful curled toes." },
  { id: "trail-sandals", name: "Trail Sandals", cost: 2, description: "Open leather straps and cozy socks." },
  { id: "wooden-clogs", name: "Bamboo Clogs", cost: 2, description: "Wooden soles with soft cloth straps." },
  { id: "lace-sneakers", name: "Adventure Sneakers", cost: 2, description: "Canvas shoes with little laces." },
  { id: "rain-galoshes", name: "Puddle Boots", cost: 2, description: "Rubber boots for rainy paths." },
  { id: "fur-moccasins", name: "Fuzzy Moccasins", cost: 2, description: "Suede shoes with fluffy cuffs." },
  { id: "guardian-greaves", name: "Guardian Shoes", cost: 2, description: "Rounded armor plates protect your toes." },
  { id: "ribbon-flats", name: "Ribbon Flats", cost: 2, description: "Light shoes with crossed ankle ribbons." },
  { id: "cloth-kungfu-shoes", name: "Mountain Cloth Shoes", cost: 2, description: "Simple cloth shoes with thin soft soles." },
  { id: "lotus-shoes", name: "Lotus Slippers", cost: 2, description: "Pink lotus stitches on soft ivory shoes." },
  { id: "star-shoes", name: "Star Moon Boots", cost: 2, description: "Little stars and moons for your next adventure." },
  { id: "bamboo-shoes", name: "Bamboo Trail Boots", cost: 2, description: "Leaf-green ties and sturdy woodland soles." },
  { id: "snow-shoes", name: "Snow Cloud Boots", cost: 2, description: "Soft white boots with tiny blue snowflakes." },
  { id: "ember-shoes", name: "Ember Gold Boots", cost: 2, description: "Warm red boots with golden flame stitches." },
].map(item => ({ ...item, slot: "shoes" as const, image: `/assets/room/shoes/${item.id}-atlas-v1.png` }));

export function createShoeCollection(load: (url: string) => Promise<HTMLImageElement>) {
  return createLazyArtwork(load, NEW_SHOES);
}
