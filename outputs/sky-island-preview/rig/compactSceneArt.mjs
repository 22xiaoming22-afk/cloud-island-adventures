// Display-resolution copies for regular scenery grids only. Registered enemy,
// gait and character atlases keep their exact measured source coordinates.
const limits={props:{size:1536,cols:3,rows:3},ground:{size:1024,cols:2,rows:2},fox:{size:640,cols:1,rows:1},foxWalk:{size:1024,cols:4,rows:2}};
export function compactSceneArt(name,image,makeCanvas=()=>document.createElement('canvas')){
 const fit=limits[name];if(!fit||Math.max(image.naturalWidth||image.width,image.naturalHeight||image.height)<=fit.size)return image;
 const scale=fit.size/Math.max(image.naturalWidth||image.width,image.naturalHeight||image.height),layer=makeCanvas();
 layer.width=Math.max(fit.cols,Math.round((image.naturalWidth||image.width)*scale/fit.cols)*fit.cols);layer.height=Math.max(fit.rows,Math.round((image.naturalHeight||image.height)*scale/fit.rows)*fit.rows);
 const c=layer.getContext('2d');if(!c)return image;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,0,0,layer.width,layer.height);
 // Legacy sprite consumers inspect image metadata. No reference to the large
 // source is retained by this immutable copy; picking samples this copy once.
 Object.assign(layer,{naturalWidth:layer.width,naturalHeight:layer.height,complete:true,src:image.currentSrc||image.src||'',currentSrc:image.currentSrc||image.src||''});return layer;
}
