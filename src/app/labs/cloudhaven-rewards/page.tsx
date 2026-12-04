"use client";
import { useState } from "react";
import Link from "next/link";
import { redeemAdventure,withAdventureWallet } from "@/modules/Save/adventureWallet";
import {validCloudhavenSlot} from '@/modules/Adventure/cloudhavenBackpack';
import {consumeBrowserTicket,gameUrls} from '@/modules/Network/siteRuntime.mjs';

export default function CloudhavenRewards(){
 const [message,setMessage]=useState("Adventure coins: up to 3 per day. Speaking rescues give 8 coins first time, 4 on return visits.");
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false);
 async function collect(){
  if(busy||done)return;setBusy(true);
  try{
   const ticket=new URLSearchParams(location.hash.slice(1)).get('ticket');
   if(!ticket||!/^[a-f0-9-]{36}$/.test(ticket))throw Error('link');
   let raw:unknown;
   if(gameUrls().legacy){
    const response=await fetch('http://127.0.0.1:3002/rewards/'+ticket,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('link');
    raw=await response.json();
   }else raw=await consumeBrowserTicket('rewards',ticket);
   if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('link');
   const payload=raw as Record<string,unknown>;
   if(!validCloudhavenSlot(payload.slot))throw Error('slot');
   const slot=payload.slot;
   await withAdventureWallet(slot,()=>{
   const key=`pokemon-adventure-save-v2-slot-${slot}`;
   // Read immediately before writing; never replace progress with the snapshot
   // originally sent to the island. Credit and receipt IDs are one atomic save.
   const data=JSON.parse(localStorage.getItem(key)||'null');
   if(!data?.missions?.inventory)throw Error('save');
   const result=redeemAdventure(payload.receipts,slot,data.adventureWallet);
   const balance=data.missions.inventory['Poké Coin']??0;
   if(!Number.isFinite(balance)||balance<0)throw Error('balance');
   data.missions.inventory['Poké Coin']=balance+result.coins;
   data.adventureWallet=result.ledger;data.updatedAt=new Date().toISOString();
   localStorage.setItem(key,JSON.stringify(data));
   setDone(true);setMessage(`Slot ${payload.slot}: +${result.coins} coins. My Room balance: ${balance+result.coins}. Already collected rewards cannot be paid twice.`);
   });
  }catch{setMessage('Could not collect. Your island keeps the reward list. Return there and try again.');}
  finally{setBusy(false);}
 }
 return <main style={{maxWidth:640,margin:'60px auto',padding:32,background:'#fffbed',borderRadius:24,color:'#234c40'}}><small>CLOUDHAVEN REWARDS</small><h1>A little thank-you!</h1><p role="status">{message}</p><button disabled={busy||done} onClick={collect}>{done?'Collected':'Collect adventure coins'}</button><p><Link href="/labs/cloudhaven-link?launch=1">Refresh backpack & return to island →</Link></p><Link href="/play">← Main menu</Link><p><Link href="/room">My Room →</Link></p></main>;
}
