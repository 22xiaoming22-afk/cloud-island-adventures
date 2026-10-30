import type { SaveData } from "./storage";
// Historical wire key: preserve balances and island sync without importing legacy content.
export const COIN_KEY = "Poké Coin";
export function coins(save: SaveData): number { return save.missions.inventory[COIN_KEY] ?? 0; }
export function awardCoins(save: SaveData, amount: number): SaveData {
  const value = Math.max(0, Math.round(amount));
  return value ? { ...save, missions: { ...save.missions, inventory: {
    ...save.missions.inventory, [COIN_KEY]: coins(save) + value,
  } } } : save;
}
