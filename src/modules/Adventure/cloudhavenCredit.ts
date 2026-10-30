import {backpackFor,cloudhavenAllowed,validCloudhavenSlot} from './cloudhavenBackpack';
import {redeemAdventure} from '@/modules/Save/adventureWallet';
import {writeSnapshot} from '@/modules/Save/saveSafety';

// Storage is injected for isolated acceptance tests; the live bridge passes
// localStorage. Never fall back to another slot or write before validation.
export function creditCloudhaven(storage:Storage,slot:string,receipts:unknown,now=new Date()){
 if(!validCloudhavenSlot(slot))throw Error('Invalid slot');
 if(!cloudhavenAllowed(slot,storage))throw Error('Not connected');
 const key=`pokemon-adventure-save-v2-slot-${slot}`,data=JSON.parse(storage.getItem(key)||'null');
 if(!data?.missions?.inventory)throw Error('Missing save');
 const balance=data.missions.inventory['Poké Coin']??0;
 if(!Number.isSafeInteger(balance)||balance<0)throw Error('Invalid balance');
 const result=redeemAdventure(receipts,slot,data.adventureWallet,now);
 if(!Number.isSafeInteger(balance+result.coins))throw Error('Invalid balance');
 data.missions.inventory['Poké Coin']=balance+result.coins;
 data.adventureWallet=result.ledger;data.updatedAt=now.toISOString();
 writeSnapshot(storage,key,JSON.stringify(data),value=>!!value&&typeof value==='object'&&'missions'in value);
 return {coins:result.coins,receiptIds:result.ledger.receipts,payload:backpackFor(slot,storage)};
}
