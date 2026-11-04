import {islandEntryImages} from './scripts/island-entry-images.mjs';
import {SITE_INDEXING_ENABLED} from './src/modules/Marketing/site-indexing.mjs';

/** Preserve ordinary build/start compatibility. The island proxy reads its
 * loopback port at request time; no build-time public URL or secret is baked in. */
export function createNextConfig(){return {
 experimental:{webpackBuildWorker:false},
 skipTrailingSlashRedirect:true,
 async rewrites(){return {beforeFiles:Object.entries(islandEntryImages).map(([source,destination])=>({source,destination,has:[{type:'header',key:'accept',value:'.*image/webp.*'}]})),afterFiles:[],fallback:[]};},
 async headers(){
  // Cover even framework/static responses excluded from the Auth Proxy.
  return [...Object.keys(islandEntryImages).map(source=>({source,headers:[{key:'Vary',value:'Accept'}]})),...(SITE_INDEXING_ENABLED?[]:[{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}])];
 },
};}
export default createNextConfig();
