import {SITE_INDEXING_ENABLED} from './src/modules/Marketing/site-indexing.mjs';

/** Preserve ordinary build/start compatibility. The island proxy reads its
 * loopback port at request time; no build-time public URL or secret is baked in. */
export function createNextConfig(){return {
 experimental:{webpackBuildWorker:false},
 skipTrailingSlashRedirect:true,
 async headers(){
  // Cover even framework/static responses excluded from the Auth Proxy.
  return SITE_INDEXING_ENABLED?[]:[{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}];
 },
};}
export default createNextConfig();
