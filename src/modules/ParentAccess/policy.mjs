export const PARENT_POLICY_VERSION='parent-access-v1-20261031';
export const authRequired=env=>env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'||env.NODE_ENV==='production';

function siteOrigin(raw){
 const url=new URL(raw);
 if(url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('Invalid origin');
 const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&loopback))throw Error('HTTPS required');
 return url.origin;
}
function publishable(key){
 if(/^sb_publishable_[A-Za-z0-9_-]{16,512}$/.test(key))return true;
 if(key.length>8192||!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key))return false;
 try{const payload=key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(payload)).role==='anon';}catch{return false;}
}
// These values are server-only. A secret/service-role key is never accepted.
export function parentConfig(env){
 const missing={configured:false,supabaseUrl:'',publishableKey:'',siteUrl:'',secure:false,status:'missing'};
 const url=env.SUPABASE_URL?.trim(),key=env.SUPABASE_PUBLISHABLE_KEY?.trim(),site=env.CLOUD_ISLAND_SITE_URL?.trim();
 if(!url||!key||!site)return missing;
 try{
  const supabaseUrl=siteOrigin(url),siteUrl=siteOrigin(site);
  if(!publishable(key))throw Error('Only a publishable key is supported');
  return {configured:true,supabaseUrl,publishableKey:key,siteUrl,secure:siteUrl.startsWith('https:'),status:'ready'};
 }catch{return {...missing,status:'invalid'};}
}

export function safeReturnPath(value){
 const fallback='/play';
 if(typeof value!=='string'||value.length>2048||!value.startsWith('/'))return fallback;
 let decoded=value;
 try{for(let i=0;i<3;i++){const next=decodeURIComponent(decoded);if(next===decoded)break;decoded=next;}}catch{return fallback;}
 if(/[\\\u0000-\u0020\u007f]/.test(decoded)||decoded.startsWith('//'))return fallback;
 const allowed=path=>['/','/play','/play/sky-palace','/room','/account','/parents/adult-speaking'].includes(path)||/^\/(?:labs|island)(?:\/|$)/.test(path);
 try{
  const original=new URL(value,'https://return.invalid'),expanded=new URL(decoded,'https://return.invalid');
  if(original.origin!=='https://return.invalid'||expanded.origin!==original.origin||!allowed(original.pathname)||!allowed(expanded.pathname))return fallback;
  return original.pathname+original.search;
 }catch{return fallback;}
}
export function normalizeInviteCode(value){
 if(typeof value!=='string'||value.length>80||!/^[A-Za-z0-9 -]+$/.test(value))return null;
 const trimmed=value.trim().toLowerCase();
 const legacy=trimmed.replace(/[ -]/g,'');
 if(/^[0-9a-f]{32}$/.test(legacy))return legacy;
 // Human-readable codes are accepted only as written (no interior spaces or
 // punctuation). The database requires a separately issued, live campaign.
 return /^[a-z][a-z0-9]{9,23}$/.test(trimmed)?trimmed:null;
}
export const validInviteCode=value=>normalizeInviteCode(value)!==null;
