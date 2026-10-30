export const SNOW_LAKE_ART='/assets/cultivation/snow-island/frozen-lake-v2.png';
// Same authored lake coordinates as snowLand. No changes to water collision.
export function snowLakeBoundary(project,count=96){return Array.from({length:count},(_,i)=>{const angle=i/count*Math.PI*2;return project(35+6*Math.cos(angle),26+4*Math.sin(angle));});}
export function drawSnowLake(c,project,z,image){
 if(!image?.naturalWidth)return false;
 const points=snowLakeBoundary(project),xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 // The original painted shoreline is blended across the raster snow lip.
 // Snow-bank pixels overlap the tiled shore; the painted ice stays inside it.
 c.save();c.drawImage(image,x-w*.075,y-h*.14,w*1.15,h*1.28);c.restore();return true;
}
