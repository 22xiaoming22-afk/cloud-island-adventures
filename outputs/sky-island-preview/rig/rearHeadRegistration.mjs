// A rear painting must keep its own hair, but not a larger head than the
// outfit's front painting. Scale only that rigid head about its neck anchor.
export function rearHeadScale(region, canonical) {
 if (!region?.outline?.length || !canonical) return 1;
 const width = Math.max(...region.outline.map(p => p.x)) - Math.min(...region.outline.map(p => p.x));
 if (!(width > 0 && region.h > 0 && canonical.w > 0 && canonical.h > 0)) return 1;
 return Math.min(1, canonical.w * 1.02 / width, canonical.h / region.h);
}
