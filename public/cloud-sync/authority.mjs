/** A mode check is metadata only. Never fall back after a failed/unrecognised reply. */
export async function readProgressMode(accountId,request=globalThis.fetch,signal){
 const response=await request('/api/game-progress?slot=1',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('progress_unavailable');
 const value=await response.json();
 if(value?.accountId!==accountId||typeof value?.data?.enabled!=='boolean')throw Error('progress_unavailable');
 if('preserveLegacy' in value.data){
  if(value.data.preserveLegacy!==true||value.data.enabled)throw Error('progress_unavailable');
  return 'preserved';
 }
 if(value.data.worldPreview===true){if(!value.data.enabled)throw Error('progress_unavailable');return 'world';}
 return value.data.enabled?'online':'legacy';
}
