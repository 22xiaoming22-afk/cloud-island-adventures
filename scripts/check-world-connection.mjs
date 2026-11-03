import postgres from 'postgres';
import {worldDatabaseOptions} from '../src/modules/ServerProgress/world-worker.mjs';

// Probe only the installed role and its effective privileges. No player rows.
export async function checkWorldConnection(env,connect=postgres){
 const config=worldDatabaseOptions(env);
 if(!config)return 'configuration_invalid';
 let db;
 try{
  db=connect({...config,max:1});
  return await db.begin(async sql=>{
   await sql`set transaction read only`.catch(()=>{throw Error('transaction');});
   const [role]=await sql`select current_user='skysprig_world' as expected,has_table_privilege(current_user,'private.world_checkpoint','select,insert,update,delete') as raw,has_function_privilege(current_user,'private.world_load(uuid,uuid)','execute') as can_read,has_function_privilege(current_user,'private.world_commit(uuid,uuid,uuid,bigint,bigint,jsonb,jsonb)','execute') as can_commit`;
   if(!role?.expected||role.raw||!role.can_read||!role.can_commit)return 'permission_mismatch';
   return 'verified';
  });
 }catch(error){
  return error?.code==='28P01'?'authentication_failed':error?.code==='CONNECT_TIMEOUT'?'connection_timeout':'connection_failed';
 }finally{if(db)await db.end({timeout:1}).catch(()=>{});}
}
