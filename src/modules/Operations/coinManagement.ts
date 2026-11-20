export type CoinManagementAccount={
 id:string;email:string;voiceEnabled:boolean;balance:number;
 grants:{id:string;amount:number;at:string;by:string|null}[];
};
type CoinManagementInput=
 |{action:'find';email:string}
 |{action:'permission';target:string;enabled:boolean;expected:boolean}
 |{action:'grant';target:string;amount:number;receipt:string};

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const requestUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const email=/^[^\s@]+@[^\s@]+$/;
const validEmail=(value:unknown):value is string=>typeof value==='string'&&value.length<=254&&email.test(value);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(form:URLSearchParams,keys:string[])=>[...form].length===keys.length&&keys.every(key=>form.getAll(key).length===1);

export function parseCoinManagement(form:URLSearchParams):CoinManagementInput|null{
 const action=form.get('action'),target=form.get('target')??'';
 if(action==='find'){
  const mail=form.get('email')?.trim()??'';
  return exact(form,['action','email'])&&validEmail(mail)?{action,email:mail}:null;
 }
 if(!uuid.test(target))return null;
 if(action==='permission'){
  const enabled=form.get('enabled'),expected=form.get('expected');
  return exact(form,['action','target','enabled','expected'])&&(enabled==='1'||enabled==='0')&&(expected==='1'||expected==='0')&&enabled!==expected
   ?{action,target,enabled:enabled==='1',expected:expected==='1'}:null;
 }
 if(action==='grant'){
  const raw=form.get('amount')??'',receipt=form.get('receipt')??'';
  return exact(form,['action','target','amount','receipt'])&&/^[1-9][0-9]{0,3}$/.test(raw)&&Number(raw)<=1000&&requestUuid.test(receipt)
   ?{action,target,amount:Number(raw),receipt}:null;
 }
 return null;
}

export function readCoinManagementAccount(value:unknown):CoinManagementAccount|null{
 if(!record(value)||typeof value.id!=='string'||!uuid.test(value.id)||!validEmail(value.email)||typeof value.voiceEnabled!=='boolean'
  ||typeof value.balance!=='number'||!Number.isInteger(value.balance)||value.balance<0||value.balance>1000000
  ||!Array.isArray(value.grants)||value.grants.length>20)return null;
 const grants:CoinManagementAccount['grants']=[];
 for(const item of value.grants){
  if(!record(item)||typeof item.id!=='string'||!uuid.test(item.id)||typeof item.amount!=='number'||!Number.isInteger(item.amount)||item.amount<1||item.amount>1000
   ||typeof item.at!=='string'||!Number.isFinite(Date.parse(item.at))||item.by!==null&&!validEmail(item.by))return null;
  grants.push({id:item.id,amount:item.amount,at:item.at,by:item.by});
 }
 return {id:value.id,email:value.email,voiceEnabled:value.voiceEnabled,balance:value.balance,grants};
}
