// First visible alpha row of the older padded sheets, mapped into atlas
// pixels for the front and profile cells. The padded cell is not the hat.
const paintedHatTops = {
    'leaf-headband': [-68, -76], 'cloud-crown': [-98, -96],
    'moon-tiara': [-55, -57], 'phoenix-circlet': [-58, -60],
};
export const paintedHeadwearTop = (id, side) => paintedHatTops[id]?.[Number(side)];

// Head-space values, before final display scaling; both items follow the same
// body transform afterwards. Floor and surround effects are not headwear.
export function haloAboveHeadwear(id, placement, head, brimTop, padding) {
    if (placement !== 'halo' || !head || !Number.isFinite(brimTop)) return head;
    const ring = /^(gold|moon|jade)-halo$/.test(id);
    // The ellipse includes its glow; the illustrated aura uses its drawn box.
    const bottom = head.y + (ring ? -68 : -17);
    const top = head.y + (ring ? -120 : -127);
    const rise = Math.max(0, Math.min(bottom - brimTop + 8, padding + top - 3));
    return rise ? { x: head.x, y: head.y - rise } : head;
}
