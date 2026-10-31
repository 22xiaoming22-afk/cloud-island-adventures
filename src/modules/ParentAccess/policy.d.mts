export const PARENT_POLICY_VERSION:'parent-access-v1-20261031';
export type ParentConfig={configured:boolean;supabaseUrl:string;publishableKey:string;siteUrl:string;secure:boolean;status:'ready'|'missing'|'invalid'};
export function authRequired(env:Record<string,string|undefined>):boolean;
export function parentConfig(env:Record<string,string|undefined>):ParentConfig;
export function safeReturnPath(value:unknown):string;
export function normalizeInviteCode(value:unknown):string|null;
export function validInviteCode(value:unknown):boolean;
