// Screen-space facing, independent of the isometric world coordinates.
export function motionFacing(dx,dy,previous='front') {
 if(Math.hypot(dx,dy)<.001)return previous;
 if(Math.abs(dy)>Math.abs(dx)*.8)return dy>0?'front':'back';
 return dx<0?'left':'right';
}
export function motionCell(facing,phase) {
 const row=facing==='front'?0:facing==='back'?1:2;
 return {column:((Math.floor(phase)%4)+4)%4,row,flip:facing==='right'};
}
export const motionOutfits=['cloud-robes','forest-explorer'];
