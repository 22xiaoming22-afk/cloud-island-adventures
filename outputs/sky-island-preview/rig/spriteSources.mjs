// Keep derived sprite cells tied to the original atlas. Picking must never
// read a GPU canvas back every time a creature advances to a new walk cell.
const sources=new WeakMap();
export function registerSpriteSource(cell,image,rect){sources.set(cell,{image,rect});return cell;}
export const spriteSource=image=>sources.get(image)||null;
