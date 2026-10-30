import fs from 'node:fs';
import path from 'node:path';

// Prefer the hydrated local copy, while keeping newly edited artwork current.
// stat reads metadata only: it does not download a cloud-only image.
export function preferredAssetPath(sourceRoot,cacheRoot,relative){
 const source=path.join(sourceRoot,relative),cached=path.join(cacheRoot,relative);
 if(source===cached)return source;
 let sourceInfo,cacheInfo;
 try{sourceInfo=fs.statSync(source);}catch{}
 try{cacheInfo=fs.statSync(cached);}catch{}
 if(!cacheInfo||sourceInfo&&sourceInfo.mtimeMs>cacheInfo.mtimeMs+1)return source;
 return cached;
}
