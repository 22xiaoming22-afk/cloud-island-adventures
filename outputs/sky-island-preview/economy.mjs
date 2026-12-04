import {pendingReceipts,requestShopSync,shopSyncStatus} from './rig/shopSync.mjs';
export const utcDay=()=>new Date().toISOString().slice(0,10);
export function normalizeEarnings(raw){
 const result=raw||{id:crypto.randomUUID(),kills:0,events:[],receipts:[]};
 if(typeof result.id!=='string'||!/^[a-f0-9-]{36}$/.test(result.id)||!Number.isInteger(result.kills)||result.kills<0||!Array.isArray(result.events)||result.events.length>20000||!result.events.every(x=>typeof x==='string'&&x.length<150)||!Array.isArray(result.receipts)||result.receipts.length>100||!result.receipts.every(r=>r&&typeof r.id==='string'&&/^[a-zA-Z0-9:-]{1,120}$/.test(r.id)&&['1','2','3','test'].includes(r.slot)&&r.amount===1&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)))throw Error('Invalid adventure earnings');
 return {...result,events:[...result.events],receipts:result.receipts.map(r=>({...r})),synced:Array.isArray(result.synced)?result.synced.filter(id=>typeof id==='string'&&result.receipts.some(r=>r.id===id)).slice(-100):[]};
}
export function earnCoin(s,event,date=utcDay()){
 if(s.creative||!s.backpack)return false;
 s.earnings??=normalizeEarnings();const e=s.earnings,key=s.backpack.slot+':'+event;
 if(e.events.includes(key))return false;e.events.push(key);
 e.receipts=e.receipts.filter(r=>r.date>=new Date(Date.parse(date)-7*86400000).toISOString().slice(0,10));
 if(e.receipts.filter(r=>r.slot===s.backpack.slot&&r.date===date).length>=3)return false;
 e.receipts.push({id:e.id+':'+e.events.length,slot:s.backpack.slot,date,amount:1});return true;
}
export function countHunt(s){if(s.creative||!s.backpack)return;s.earnings??=normalizeEarnings();s.earnings.kills++;if(s.earnings.kills%3===0)earnCoin(s,'hunt-'+s.earnings.kills);}
export function mountEarnings(getState,save,notify){
 const panel=document.createElement('section');panel.className='save-panel';panel.innerHTML='<small>ADVENTURE COINS</small><h3>Small rewards, big adventures</h3><p>Defeat three wild creatures, defend a night, or finish a Lantern story for the first time. Earn 1 coin, up to 3 each day.</p><p class="earnings-count"></p><button>Send coins to My Room</button><p>Speaking rescues: 8 coins first time, 4 on return visits.</p>';
 document.querySelector('aside').prepend(panel);
 function receipts(){const s=getState(),earliest=new Date(Date.now()-7*86400000).toISOString().slice(0,10);return(s.earnings?.receipts||[]).filter(r=>r.slot===s.backpack?.slot&&r.date>=earliest);}
 panel.querySelector('button').textContent='Retry coin sync';
 panel.querySelector('button').onclick=()=>{requestShopSync();notify('Checking My Room. Your rewards stay saved until received.');};
 return()=>{const s=getState(),today=receipts().filter(r=>r.date===utcDay()).length;panel.querySelector('.earnings-count').textContent=s.creative?'Creative: no coin rewards':`${today} / 3 coins earned today · ${pendingReceipts(s).length} waiting to sync. ${shopSyncStatus()}`;};
}
