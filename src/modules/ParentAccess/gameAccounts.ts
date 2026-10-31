import 'server-only';
import type {ParentEnvironment} from './server';

export type GameAccount={username:'nicolas'|'gm';displayName:'nicolas'|'GM';email:string};

function guardianAddress(raw:unknown):string|null{
 if(typeof raw!=='string'||raw.length>512||/[\u0000-\u001f\u007f]/.test(raw))return null;
 const value=raw.trim().toLowerCase();
 if(value.length>254||/[\s<>,;:"\\]/.test(value))return null;
 const parts=value.split('@');
 if(parts.length!==2)return null;
 const [local,domain]=parts;
 if(!local||local.length>64||local.startsWith('.')||local.endsWith('.')||local.includes('..'))return null;
 const labels=domain.split('.');
 if(labels.length<2||!labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))||!/^[a-z]{2,63}$/.test(labels.at(-1)||''))return null;
 return value;
}

/** Server-only bindings, never a password store or an authorization role. */
export function gameAccountConfig(env:ParentEnvironment=process.env){
 const player=env.GAME_ACCOUNT_NICOLAS_EMAIL,test=env.GAME_ACCOUNT_GM_EMAIL;
 if(!player?.trim()||!test?.trim())return {configured:false,status:'missing' as const};
 const first=guardianAddress(player),second=guardianAddress(test);
 return first&&second&&first!==second?{configured:true,status:'ready' as const}:{configured:false,status:'invalid' as const};
}

/** Missing/bad/ambiguous bindings disable both fixed family login names. */
export function resolveGameAccount(value:unknown,env:ParentEnvironment=process.env):GameAccount|null{
 if(typeof value!=='string'||value.length>32||/[^\x20-\x7e]/.test(value)||!gameAccountConfig(env).configured)return null;
 const username=value.trim().toLowerCase();
 if(username==='nicolas')return {username,displayName:'nicolas',email:guardianAddress(env.GAME_ACCOUNT_NICOLAS_EMAIL)!};
 if(username==='gm')return {username,displayName:'GM',email:guardianAddress(env.GAME_ACCOUNT_GM_EMAIL)!};
 return null;
}
