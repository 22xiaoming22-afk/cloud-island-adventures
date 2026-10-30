// Only the explicitly linked Parent Test backpack receives testing resources.
export function refillParentResources(state) {
  if (state.backpack?.slot !== 'test') return false;
  let changed = false;
  for (const resource of ['wood', 'stone', 'crystal']) {
    if (state.materials[resource] < 10000) {
      state.materials[resource] = 10000;
      changed = true;
    }
  }
  return changed;
}
