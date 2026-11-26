// A production NextRequest can wrap an empty POST in a non-null stream.
// Check that it has ended; never parse or retain request bodies.
export async function emptyBody(request:Request){
 const length=request.headers.get('content-length');
 if(length!==null&&length!=='0')return false;
 const reader=request.body?.getReader();
 if(!reader)return true;
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const empty=await Promise.race([reader.read().then(part=>part.done),new Promise<boolean>(resolve=>{timer=setTimeout(()=>resolve(false),1000);})]);
  if(!empty)void reader.cancel().catch(()=>{});
  return empty;
 }finally{clearTimeout(timer);reader.releaseLock();}
}
