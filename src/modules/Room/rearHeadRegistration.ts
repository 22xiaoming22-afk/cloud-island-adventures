import type {IdentityRegion} from './characterIdentity';

// Match the outfit's head proportions without stretching its body or clothes.
export function rearHeadScale(region:IdentityRegion|undefined,canonical:IdentityRegion|undefined):number {
 if(!region?.outline?.length||!canonical)return 1;
 const width=Math.max(...region.outline.map(p=>p.x))-Math.min(...region.outline.map(p=>p.x));
 if(!(width>0&&region.h>0&&canonical.w>0&&canonical.h>0))return 1;
 return Math.min(1,canonical.w*1.02/width,canonical.h/region.h);
}
