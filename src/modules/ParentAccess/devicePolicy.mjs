// Local-only ownership marker. Never parse, migrate or upload saved progress.
export const DEVICE_OWNER_KEY='cloud-island-parent-device-owner-v1';
export const isParentUserId=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function isLocalProgressKey(key){
 return typeof key==='string'&&(
  /^pokemon-adventure-(?:save(?:-|$)|active-slot(?:-|$))/.test(key)||
  /^cloudhaven\.private-preview\.world\.v1(?:\.|$)/.test(key)||
  key==='cloudhaven.active-slot'
 );
}

function evaluate(storage,userId,claim){
 if(!isParentUserId(userId))return {status:'invalid-user'};
 try{
  if(!storage||typeof storage.key!=='function'||!Number.isInteger(storage.length)||storage.length<0||storage.length>20000)throw Error('Storage unavailable');
  const owner=storage.getItem(DEVICE_OWNER_KEY);
  if(owner!==null)return {status:owner===userId?'allowed':'different-owner'};
  let existing=false;
  for(let index=0;index<storage.length;index++)if(isLocalProgressKey(storage.key(index))){existing=true;break;}
  if(existing&&!claim)return {status:'claim-required'};
  // Recheck immediately before writing. An existing different owner is never
  // replaced, including after a confirmation displayed in an earlier tab.
  const current=storage.getItem(DEVICE_OWNER_KEY);
  if(current!==null)return {status:current===userId?'allowed':'different-owner'};
  storage.setItem(DEVICE_OWNER_KEY,userId);
  if(storage.getItem(DEVICE_OWNER_KEY)!==userId)return {status:'storage-unavailable'};
  return {status:'allowed'};
 }catch{return {status:'storage-unavailable'};}
}

export function checkDeviceAccount(storage,userId){return evaluate(storage,userId,false);}
export function claimDeviceAccount(storage,userId){return evaluate(storage,userId,true);}
