/** Preserve ordinary build/start compatibility. The island proxy reads its
 * loopback port at request time; no build-time public URL or secret is baked in. */
export function createNextConfig(){return {
 experimental:{webpackBuildWorker:false},
 skipTrailingSlashRedirect:true,
};}
export default createNextConfig();
