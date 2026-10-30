import type { SaveData, SaveSlot } from "@/modules/Save/storage";

export const PARENT_TEST_COIN_BALANCE = 10_000;

// Parent-authorized replenishing test wallet; children's saves are never funded.
export function refillParentTestCoins(save: SaveData, slot: SaveSlot, currency: string): SaveData {
  if (slot !== "test") return save;
  const balance = save.missions.inventory[currency] ?? 0;
  if (balance >= PARENT_TEST_COIN_BALANCE) return save;
  return { ...save, missions: { ...save.missions, inventory: {
    ...save.missions.inventory, [currency]: PARENT_TEST_COIN_BALANCE,
  } } };
}
