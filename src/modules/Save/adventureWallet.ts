export type AdventureReceipt = { id: string; slot: string; date: string; amount: 1 };
export type AdventureLedger = { receipts: string[]; days: Record<string, number>; credited?: number };
export function normalizeAdventureLedger(raw?: Partial<AdventureLedger>): AdventureLedger {
  return { receipts: Array.isArray(raw?.receipts) ? raw.receipts.filter(v=>typeof v==='string').slice(-4096) : [], days: Object.fromEntries(Object.entries(raw?.days??{}).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=3)),credited:Number.isSafeInteger(raw?.credited)&&raw!.credited!>=0?raw!.credited:0 };
}
export function redeemAdventure(raw: unknown, slot: string, previous?: AdventureLedger, now=new Date()) {
  if(!Array.isArray(raw)||raw.length>100)throw Error('Invalid rewards');
  const ledger=normalizeAdventureLedger(previous), today=now.toISOString().slice(0,10), earliest=new Date(now.getTime()-7*86400000).toISOString().slice(0,10);
  let coins=0;
  for(const value of raw){
    const r=value as AdventureReceipt;
    if(!r||r.slot!==slot||r.amount!==1||typeof r.id!=='string'||!/^[a-zA-Z0-9:-]{1,120}$/.test(r.id)||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||r.date>today||r.date<earliest)throw Error('Invalid rewards');
    if(ledger.receipts.includes(r.id))continue;
    ledger.receipts.push(r.id);
    // Both the earned day and redemption day have a cap; stored rewards cannot
    // be stockpiled into a large shopping payout.
    if((ledger.days[r.date]??0)>=3||(ledger.days[today]??0)>=3)continue;
    ledger.days[r.date]=(ledger.days[r.date]??0)+1;
    if(r.date!==today)ledger.days[today]=(ledger.days[today]??0)+1;
    coins++;
  }
  ledger.receipts=ledger.receipts.slice(-4096);
  ledger.credited=(ledger.credited||0)+coins;
  return {coins,ledger};
}

// Preserve a new island credit if another tab writes an older in-memory save.
// The monotonic credit count is not a balance: spending never reduces it.
export function mergeAdventureCredit<T extends {adventureWallet?:AdventureLedger;missions:{inventory:Record<string,number>}}>(save:T,latest?:T|null):T{
 const incoming=normalizeAdventureLedger(save.adventureWallet),disk=normalizeAdventureLedger(latest?.adventureWallet),delta=(disk.credited||0)-(incoming.credited||0);
 const receipts=[...new Set([...incoming.receipts,...disk.receipts])].slice(-4096);
 const days={...incoming.days};for(const [day,count] of Object.entries(disk.days))days[day]=Math.max(days[day]||0,count);
 if(delta<=0&&receipts.length===incoming.receipts.length&&Object.entries(days).every(([day,count])=>incoming.days[day]===count))return save;
 return {...save,adventureWallet:{receipts,days,credited:Math.max(incoming.credited||0,disk.credited||0)},missions:{...save.missions,inventory:{...save.missions.inventory,'Poké Coin':(save.missions.inventory['Poké Coin']||0)+Math.max(0,delta)}}};
}

// Island redemption and story completion share a read/modify/write across tabs.
export function withAdventureWallet<T>(slot:string,work:()=>T):Promise<T>{
 if(typeof navigator!=='undefined'&&navigator.locks)return navigator.locks.request('skysprig-adventure-coins:'+slot,work);
 return Promise.resolve(work());
}
