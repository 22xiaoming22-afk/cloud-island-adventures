// Rescue art is layered separately from the transparent companions used in My Room.
// Existing fully illustrated portraits remain unchanged.
const HABITATS: Record<string, "grove" | "courtyard" | "shore" | "mountain"> = {
  "Hazel Chipmunk": "grove", "Ink Tanuki": "courtyard", "Rust Red Panda": "mountain",
  "Lilac Hippo": "shore", "Cocoa Wombat": "courtyard",
  "Petal Elephant": "courtyard", "Peach Goat": "grove", "Mint Tapir": "courtyard",
  "Amber Kangaroo": "grove", "Moss Sloth": "grove",
  "Berry Hamster": "grove", "Pebble Badger": "courtyard", "Clover Alpaca": "mountain",
  "Maple Beaver": "courtyard", "Daisy Duckling": "shore",
  "Moss Raccoon": "courtyard", "Petal Squirrel": "grove", "Dew Hedgehog": "grove",
  "Rain Dragon": "courtyard", "Dawn Phoenix": "mountain", "Jade Qilin": "grove",
  "Crystal Snail": "grove", "Lantern Moth": "courtyard", "Lotus Duck": "shore",
  "Reed Ferret": "courtyard", "Sun Capybara": "courtyard", "Maple Bat": "grove",
  "Silver Seal": "shore", "Plum Parrot": "courtyard", "Jade Pangolin": "mountain",
  "Silk Spider": "grove", "Tide Axolotl": "shore", "Sand Meerkat": "shore",
  "Honey Bee": "grove", "Acorn Mouse": "grove", "Fern Gecko": "courtyard",
  "Coral Crab": "shore", "Mint Koala": "grove", "Peach Piglet": "courtyard",
  "Willow Pony": "mountain", "Pebble Penguin": "shore", "Apricot Monkey": "grove",
  "Rose Flamingo": "shore",
};

export function cultivationSceneBackground(beastName: string): string | undefined {
  const habitat = HABITATS[beastName];
  return habitat ? `/assets/cultivation/scenes/${habitat}-v1.png` : undefined;
}
