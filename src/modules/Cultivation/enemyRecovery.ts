type RecoverableEnemy = { hp: number; maxHp: number };
// Transient combat clocks: no wall-clock healing, save migration or resurrection.
const recovery = new WeakMap<RecoverableEnemy, { hp: number; quiet: number; progress: number }>();
export function recoverEnemy(enemy: RecoverableEnemy, dt: number, disengaged: boolean) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  if (!Number.isFinite(enemy.hp) || !Number.isFinite(enemy.maxHp) || enemy.hp <= 0 || enemy.hp >= enemy.maxHp) {
    recovery.delete(enemy);
    return;
  }
  let state = recovery.get(enemy);
  if (!state || enemy.hp < state.hp) {
    state = { hp: enemy.hp, quiet: 0, progress: 0 };
    recovery.set(enemy, state);
    return;
  }
  const elapsed = Math.min(dt, .1), previous = state.quiet;
  state.quiet += elapsed;
  const delay = disengaged ? 6 : 8;
  const eligible = Math.max(0, state.quiet - Math.max(previous, delay));
  // In combat: one HP per two seconds after an eight-second break in damage.
  // Disengaged: ten percent per second, with a one-HP-per-second minimum.
  state.progress += eligible * (disengaged ? Math.max(1, enemy.maxHp * .1) : .5);
  const amount = Math.floor(state.progress + 1e-9);
  if (amount > 0) {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + amount);
    state.progress = Math.max(0, state.progress - amount);
  }
  state.hp = enemy.hp;
}
