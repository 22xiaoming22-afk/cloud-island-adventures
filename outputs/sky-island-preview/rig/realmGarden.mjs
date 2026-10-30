// One locally authored atlas: the dry garden on the left, watered flowers on the right.
export const REALM_GARDEN_ART = '/assets/cultivation/realm-water-flowerbed-v1.png';

const WATERFALL_GARDEN = 'waterfall-garden';
const registrations = new WeakMap();
const makeGardenCanvas = () => globalThis.document?.createElement('canvas');

export function realmGardenPosition(realm) {
  const goal = realm?.goals?.[1];
  if (realm?.id !== WATERFALL_GARDEN || !Number.isFinite(goal?.x) || !Number.isFinite(goal?.y)) return null;
  return {x: goal.x + .45, y: goal.y - .45};
}

// Reading a visual state never normalizes saves, advances a task, or grants a reward.
export function realmGardenBloom(progress, id = WATERFALL_GARDEN) {
  return progress?.runs?.[id]?.phase === 'ready' ||
    (Array.isArray(progress?.done) && progress.done.includes(id));
}

/** Alpha is sampled once. Both cells share the union crop and the same ground anchor. */
export function registerRealmGardenArt(image, makeCanvas = makeGardenCanvas) {
  if (!image || typeof image !== 'object') return null;
  const width = image.naturalWidth, height = image.naturalHeight;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 1 || width % 2) return null;
  if (registrations.has(image)) return registrations.get(image);

  const cellWidth = width / 2;
  const sampleRatio = Math.min(1, 256 / cellWidth, 256 / height);
  const sampleWidth = Math.max(1, Math.round(cellWidth * sampleRatio));
  const sampleHeight = Math.max(1, Math.round(height * sampleRatio));
  const sample = makeCanvas();
  if (!sample) return null;
  sample.width = sampleWidth * 2;
  sample.height = sampleHeight;
  const context = sample.getContext('2d', {willReadFrequently: true});
  if (!context) return null;

  try {
    context.drawImage(image, 0, 0, sample.width, sample.height);
    const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
    if (pixels.length < sample.width * sample.height * 4) {
      registrations.set(image, null);
      return null;
    }
    let left = sampleWidth, right = -1, top = sampleHeight, bottom = -1;
    for (let frame = 0; frame < 2; frame++) {
      let painted = 0, transparent = 0;
      for (let y = 0; y < sampleHeight; y++) for (let x = 0; x < sampleWidth; x++) {
        const alpha = pixels[(y * sample.width + frame * sampleWidth + x) * 4 + 3];
        if (alpha <= 18) {
          transparent++;
          continue;
        }
        painted++;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      // Missing cells and opaque background rectangles must not become game props.
      if (!painted || transparent < sampleWidth * sampleHeight * .01) {
        registrations.set(image, null);
        return null;
      }
    }

    const x = Math.max(0, Math.floor((left - 2) * cellWidth / sampleWidth));
    const y = Math.max(0, Math.floor((top - 2) * height / sampleHeight));
    const cropWidth = Math.min(cellWidth, Math.ceil((right + 3) * cellWidth / sampleWidth)) - x;
    const cropHeight = Math.min(height, Math.ceil((bottom + 3) * height / sampleHeight)) - y;
    const cacheRatio = Math.min(1, 256 / cropWidth, 256 / cropHeight);
    const frames = [];
    for (let frame = 0; frame < 2; frame++) {
      const layer = makeCanvas();
      if (!layer) return null;
      layer.width = Math.max(1, Math.round(cropWidth * cacheRatio));
      layer.height = Math.max(1, Math.round(cropHeight * cacheRatio));
      const layerContext = layer.getContext('2d');
      if (!layerContext) return null;
      layerContext.drawImage(image, frame * cellWidth + x, y, cropWidth, cropHeight,
        0, 0, layer.width, layer.height);
      frames.push(layer);
    }
    const displayRatio = Math.min(160 / cropWidth, 110 / cropHeight);
    const registration = Object.freeze({
      frames: Object.freeze(frames),
      crop: Object.freeze({x, y, width: cropWidth, height: cropHeight}),
      width: cropWidth * displayRatio,
      height: cropHeight * displayRatio,
    });
    registrations.set(image, registration);
    return registration;
  } catch {
    registrations.set(image, null);
    return null;
  }
}

/** No shape fallback: loading or invalid artwork simply waits for the real bitmap. */
export function drawRealmGarden(context, image, point, scale = 1, bloom = false, {makeCanvas = makeGardenCanvas} = {}) {
  if (!context || typeof context.drawImage !== 'function' || !Number.isFinite(point?.x) ||
    !Number.isFinite(point?.y) || !Number.isFinite(scale) || scale <= 0) return false;
  const art = registerRealmGardenArt(image, makeCanvas);
  if (!art) return false;
  const width = art.width * scale, height = art.height * scale;
  context.drawImage(art.frames[bloom === true ? 1 : 0], point.x - width / 2,
    point.y + 14 * scale - height, width, height);
  return true;
}

// The visible flower heads count as a click; navigation still targets the authored goal.
// Sight and distance remain the responsibility of the realm interaction controller.
export function realmGardenHit(mx, my, project, scale, realm, progress) {
  const position = realmGardenPosition(realm), run = progress?.runs?.[WATERFALL_GARDEN];
  if (!position || typeof project !== 'function' || !Number.isFinite(mx) || !Number.isFinite(my) ||
    !Number.isFinite(scale) || scale <= 0 || run?.phase !== 'work' || run.step !== 1 ||
    realmGardenBloom(progress)) return null;
  const point = project(position.x, position.y);
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
  if (Math.abs(mx - point.x) > 88 * scale || my < point.y - 110 * scale || my > point.y + 32 * scale) return null;
  return {kind: 'goal', ...realm.goals[1]};
}

// A broad flower-head touch target must not steal an attack on a creature
// painted in front of the bed. Other NPC, seal and ground priorities stay intact.
export function gardenForegroundEnemy(interaction, enemy, realm) {
  const bed = realmGardenPosition(realm), goal = realm?.goals?.[1];
  return !!bed && interaction?.kind === 'goal' && interaction.x === goal.x &&
    interaction.y === goal.y && enemy?.hp > 0 &&
    Number.isFinite(enemy.x) && Number.isFinite(enemy.y) &&
    enemy.x + enemy.y > bed.x + bed.y - .05;
}
