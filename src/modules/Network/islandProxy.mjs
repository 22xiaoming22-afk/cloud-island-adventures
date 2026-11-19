export function islandProxyPort(env){const raw=env.CLOUDHAVEN_PORT??'3002';if(!/^\d{1,5}$/.test(raw)||Number(raw)<1||Number(raw)>65535)throw Error('Invalid internal island port');return Number(raw);}

const localReviewFiles=new Set(['equipment-redraw-review.html','weapon-action-review.html']);
const localReviewParams=new Set(['tour','stress','rig-audit']);

// A fixed-loopback, read-only asset/page proxy. Never forward browser cookies,
// credentials, user data POSTs, arbitrary origins, or redirects to other hosts.
export async function proxyIslandRequest(request,parts,env=process.env,fetcher=fetch){
 const headers=new Headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'});
 const reply=(text,status)=>new Response(request.method==='HEAD'?null:text,{status,headers});
 if(env.CLOUD_ISLAND_NETWORK_PREVIEW!=='1')return reply('Not found',404);
 if(!['GET','HEAD'].includes(request.method)){headers.set('Allow','GET, HEAD');return reply('Method not allowed',405);}
 const incoming=new URL(request.url);
 if(env.NODE_ENV==='production'){
  const page=Array.isArray(parts)&&(parts.length===0||parts.length===1&&/^(?:index|starter)\.html$/i.test(parts[0]));
  const review=Array.isArray(parts)&&parts.some(part=>localReviewFiles.has(String(part).toLowerCase()));
  if(review||page&&[...incoming.searchParams.keys()].some(key=>localReviewParams.has(key.toLowerCase())))return reply('Not found',404);
 }
 // Next custom redirects match an optional trailing slash and can loop.
 // Redirect only the exact bare URL here, after seeing the original request.
 if(incoming.pathname==='/island'){headers.set('Location','/island/'+incoming.search);return reply(null,307);}
 if(!Array.isArray(parts)||parts.length>20||parts.some(part=>typeof part!=='string'||!part||part==='.'||part==='..'||part.length>150||!/^[A-Za-z0-9_.-]+$/.test(part)))return reply('Invalid island path',400);
 let connectTimer;
 try{
  const target=new URL('http://127.0.0.1:'+islandProxyPort(env)+'/'+parts.map(encodeURIComponent).join('/'));
  target.search=incoming.search;
  const upstreamHeaders=new Headers();for(const name of ['accept','if-none-match']){const value=request.headers.get(name);if(value)upstreamHeaders.set(name,value);}
  const connectionDeadline=new AbortController();
  connectTimer=setTimeout(()=>connectionDeadline.abort(),15000);
  const response=await fetcher(target,{method:request.method,headers:upstreamHeaders,redirect:'error',cache:'no-store',signal:AbortSignal.any([request.signal,connectionDeadline.signal])});
  // The deadline is for response headers, not an entire large artwork/audio
  // stream on a slow connection. Client cancellation still follows request.signal.
  clearTimeout(connectTimer);
  for(const name of ['content-type','cache-control','etag','vary','last-modified']){const value=response.headers.get(name);if(value)headers.set(name,value);}
  return new Response(request.method==='HEAD'||[204,304].includes(response.status)?null:response.body,{status:response.status,headers});
 }catch{return reply('Cloudhaven is unavailable. Please try again.',502);}
 finally{clearTimeout(connectTimer);}
}
