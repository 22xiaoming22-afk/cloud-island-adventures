type RecoveryClock = { hp:number; quiet:number; progress:number; away?:number };
type RecoverableEnemy = { hp: number; maxHp: number; cloudRecovery?:RecoveryClock|null };
// Transient combat clocks: no wall-clock healing, save migration or resurrection.
const recovery = new WeakMap<RecoverableEnemy, RecoveryClock>();
export function recoverEnemy(enemy: RecoverableEnemy, dt: number, disengaged: boolean) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  if (!Number.isFinite(enemy.hp) || !Number.isFinite(enemy.maxHp) || enemy.hp <= 0 || enemy.hp >= enemy.maxHp) {
    if(Object.hasOwn(enemy,'cloudRecovery'))enemy.cloudRecovery=null;else recovery.delete(enemy);
    return;
  }
  const cloud=Object.hasOwn(enemy,'cloudRecovery');
  let state = cloud?enemy.cloudRecovery:recovery.get(enemy);
  if (!state || enemy.hp < state.hp) {
    state = { hp: enemy.hp, quiet: 0, progress: 0, away: 0 };
    if(cloud)enemy.cloudRecovery=state;else recovery.set(enemy,state);
    return;
  }
  const elapsed = Math.min(dt, .1), previous = state.quiet;
  const previousAway = state.away ?? 0;
  state.quiet = Math.min(8, previous + elapsed);
  state.away = disengaged ? Math.min(6, previousAway + elapsed) : 0;
  const awayTime = disengaged ? Math.max(0, elapsed - Math.max(0, 6 - previousAway)) : 0;
  const quietTime = Math.max(0, elapsed - Math.max(0, 8 - previous));
  // In combat: one HP per two seconds after an eight-second break in damage.
  // Disengaged: ten percent per second, with a one-HP-per-second minimum.
  state.progress += awayTime * Math.max(1, enemy.maxHp * .1) + Math.max(0, quietTime - awayTime) * .5;
  const amount = Math.floor(state.progress + 1e-9);
  if (amount > 0) {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + amount);
    state.progress = Math.max(0, state.progress - amount);
  }
  state.hp = enemy.hp;
}
