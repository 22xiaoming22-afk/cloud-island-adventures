-- READ-ONLY review. No application rows, Auth users, emails, codes, or secrets
-- are selected. Run after the reviewed CLI-generated migration has been applied.

-- Expected: all five objects exist. This query is also safe before installation.
select
  pg_catalog.to_regclass('public.parent_access') is not null as access_exists,
  pg_catalog.to_regclass('private.invite_codes') is not null as invites_exist,
  pg_catalog.to_regclass('private.invite_attempts') is not null as attempts_exist,
  pg_catalog.to_regprocedure('public.redeem_parent_invite(text,text,boolean)') is not null as wrapper_exists,
  pg_catalog.to_regprocedure('private.redeem_parent_invite_impl(text,text,boolean)') is not null as implementation_exists;

-- Expected: all three tables have RLS enabled; no client role owns them.
select n.nspname as schema_name, c.relname as table_name,
  pg_catalog.pg_get_userbyid(c.relowner) as owner,
  c.relrowsecurity as rls_enabled, c.relforcerowsecurity as force_rls
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where (n.nspname,c.relname) in (
  ('public','parent_access'),('private','invite_codes'),('private','invite_attempts'))
  and c.relkind='r'
order by 1,2;

-- Expected: authenticated SELECT own user_id only on parent_access; no private
-- policies (non-owner callers are denied). Review unexpected extra policies.
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_catalog.pg_policies
where (schemaname,tablename) in (
  ('public','parent_access'),('private','invite_codes'),('private','invite_attempts'))
order by 1,2,3;

-- Expected: authenticated SELECT on parent_access only; all other booleans false.
select roles.role_name,n.nspname as schema_name,c.relname as table_name,
  pg_catalog.has_table_privilege(roles.role_name,c.oid,'select') as can_select,
  pg_catalog.has_table_privilege(roles.role_name,c.oid,'insert,update,delete,truncate,references,trigger') as has_write_privilege
from (values ('anon'),('authenticated')) as roles(role_name)
cross join pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where (n.nspname,c.relname) in (
  ('public','parent_access'),('private','invite_codes'),('private','invite_attempts'))
  and c.relkind='r'
order by 1,2,3;

-- Expected: wrapper security_definer=false; implementation=true; both empty
-- search_path, no PUBLIC/anon execute, authenticated execute=true. Only the
-- implementation contains auth.uid(); the wrapper delegates without privileges.
select n.nspname as schema_name,p.proname,
  pg_catalog.pg_get_userbyid(p.proowner) as owner,
  p.prosecdef as security_definer,p.proconfig as function_settings,
  pg_catalog.has_function_privilege('anon',p.oid,'execute') as anon_execute,
  pg_catalog.has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute,
  exists(select 1 from pg_catalog.aclexplode(
    coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
    where a.grantee=0 and a.privilege_type='EXECUTE') as public_execute,
  pg_catalog.strpos(p.prosrc,'auth.uid()')>0 as body_checks_uid
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where p.oid in (
  pg_catalog.to_regprocedure('public.redeem_parent_invite(text,text,boolean)'),
  pg_catalog.to_regprocedure('private.redeem_parent_invite_impl(text,text,boolean)'))
order by 1,2;

-- Expected: authenticated private USAGE only (needed by invoker wrapper).
-- anon and PUBLIC have no private schema rights; nobody here gets CREATE.
select roles.role_name,
  pg_catalog.has_schema_privilege(roles.role_name,n.oid,'usage') as private_usage,
  pg_catalog.has_schema_privilege(roles.role_name,n.oid,'create') as private_create
from (values ('anon'),('authenticated')) as roles(role_name)
cross join pg_catalog.pg_namespace n where n.nspname='private'
order by 1;
select exists(select 1 from pg_catalog.pg_namespace n,
  lateral pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a
  where n.nspname='private' and a.grantee=0) as private_has_public_schema_grant;

-- Expected: no plaintext invitation column. No row values are read.
select table_schema,table_name,column_name,data_type,is_nullable
from information_schema.columns
where (table_schema,table_name) in (
  ('public','parent_access'),('private','invite_codes'),('private','invite_attempts'))
order by table_schema,table_name,ordinal_position;
select schemaname,tablename,indexname,indexdef
from pg_catalog.pg_indexes
where (schemaname,tablename) in (
  ('public','parent_access'),('private','invite_codes'),('private','invite_attempts'))
order by 1,2,3;

-- Inventory metadata only: inspect unexpected private objects before reusing a
-- shared private schema. Do not expose this schema to the Data API.
select c.relname,c.relkind,pg_catalog.pg_get_userbyid(c.relowner) as owner
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='private' and c.relkind in ('r','v','m','S') order by 1;
select p.proname,p.prosecdef,pg_catalog.pg_get_userbyid(p.proowner) as owner
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='private' order by 1;

-- Hints only. NULL/empty does NOT prove private is excluded: PostgREST may use
-- external config. Confirm exposed schemas in Dashboard/Data API settings or
-- read-only platform config. Never add private to db-schemas/extra-search-path.
select pg_catalog.current_setting('pgrst.db_schemas',true) as session_data_api_schema_hint,
  pg_catalog.current_setting('pgrst.db_extra_search_path',true) as session_extra_search_path_hint;
select roles.rolname,settings.setting as data_api_schema_hint
from pg_catalog.pg_db_role_setting s
join pg_catalog.pg_roles roles on roles.oid=s.setrole
cross join lateral pg_catalog.unnest(s.setconfig) as settings(setting)
where roles.rolname='authenticator' and (settings.setting like 'pgrst.db_schemas=%'
  or settings.setting like 'pgrst.db_extra_search_path=%');

-- Check only Auth column metadata needed by the rollback fixture. Never ALTER
-- Auth/service-owned structures or read actual user rows to make a test pass.
select column_name,data_type,is_nullable,is_generated
from information_schema.columns
where table_schema='auth' and table_name='users'
  and column_name in ('id','email_confirmed_at','raw_user_meta_data')
order by ordinal_position;

-- Review non-internal Auth user triggers before inserting even rollback-only
-- fixtures. External HTTP/email side effects cannot be undone by SQL ROLLBACK.
-- Names only: do not dump unknown function bodies or trigger arguments/secrets.
select t.tgname,t.tgenabled,n.nspname as function_schema,p.proname as function_name
from pg_catalog.pg_trigger t
join pg_catalog.pg_proc p on p.oid=t.tgfoid
join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where t.tgrelid=pg_catalog.to_regclass('auth.users') and not t.tgisinternal
order by t.tgname;
