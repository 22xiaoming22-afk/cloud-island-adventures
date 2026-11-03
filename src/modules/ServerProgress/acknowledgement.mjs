/** A receipt UI must never celebrate before the operation has actually completed. */
export async function confirmAction(action,notify,success,purchase=false){
 try{
  if(await action()===false){notify('Not confirmed. Please check your connection and try again.');return false;}
  if(success)notify(success,purchase);
  return true;
 }catch{notify('Not confirmed yet. Reconnect and check before trying again.');return false;}
}
