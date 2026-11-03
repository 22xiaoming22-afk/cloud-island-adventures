import 'server-only';
// Staged migration: never switch live users merely because new code was shipped.
export function serverProgressEnabled(env=process.env){return env.SKYSPRIG_SERVER_PROGRESS==='1';}
