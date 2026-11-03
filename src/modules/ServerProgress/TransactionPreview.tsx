'use client';
import {useRef,useState} from 'react';
import {SharedRoom} from '@/modules/Room/SharedRoom';
import {purchaseBackground,purchaseDecoration} from '@/modules/Room/catalog';
import {purchaseAccessory} from '@/modules/Room/purchaseAccessory';
import type {RoomProgress} from '@/modules/Save/storage';

/** Development-only synthetic UI acceptance. No storage, login, microphone or network evaluator. */
export function TransactionPreview(){
 const [room,setRoom]=useState<RoomProgress>({theme:'sunny',unlockedThemeIds:['sunny'],outfit:'forest',hat:'none',avatarId:'forest-explorer',unlockedAvatarIds:['forest-explorer'],unlockedAccessoryIds:['leaf-headband'],accessories:{head:null,hand:null,back:null,aura:null,shoes:null},unlockedDecorationIds:[],decorations:Array(14).fill('none'),companionId:null});
 const [coins,setCoins]=useState(20),[waiting,setWaiting]=useState(false),[count,setCount]=useState(0);
 const resolve=useRef<((accepted:boolean)=>void)|null>(null);
 const wait=()=>new Promise<boolean>(done=>{resolve.current=done;setWaiting(true);setCount(n=>n+1);});
 const settle=(accepted:boolean)=>{const done=resolve.current;resolve.current=null;setWaiting(false);done?.(accepted);};
 return <><section style={{position:'relative',zIndex:10000,padding:16,background:'#151719',color:'#fff'}} aria-label="Synthetic transaction controls">
  <strong>LOCAL SYNTHETIC TEST · no player saves or server accounts</strong>
  <p>Requests: <output>{count}</output> · Balance: <output>{coins}</output> · {waiting?'Awaiting test acknowledgement':'Ready'}</p>
  <button disabled={!waiting} onClick={()=>settle(true)}>Confirm test response</button>{' '}
  <button disabled={!waiting} onClick={()=>settle(false)}>Reject test response</button>
 </section><SharedRoom room={room} companions={[]} coins={coins} onBack={()=>{}}
  onChange={async next=>{if(!await wait())return false;setRoom(next);return true;}}
  onBuyAvatar={async item=>{if(!await wait())return false;if(room.unlockedAvatarIds.includes(item.id)||coins<item.cost)return false;setCoins(coins-item.cost);setRoom({...room,avatarId:item.id,unlockedAvatarIds:[...room.unlockedAvatarIds,item.id]});return true;}}
  onBuyAccessory={async item=>{if(!await wait())return false;const result=purchaseAccessory(room,coins,item.id);if(!result)return false;setCoins(result.coins);setRoom(result.room);return true;}}
  onBuyBackground={async item=>{if(!await wait())return false;const result=purchaseBackground(room,coins,item.id);if(!result)return false;setCoins(result.coins);setRoom(result.room);return true;}}
  onBuyDecoration={async(item,slot)=>{if(!await wait())return false;const result=purchaseDecoration(room,coins,item.id,slot);if(!result)return false;setCoins(result.coins);setRoom(result.room);return true;}}
 /></>;
}
