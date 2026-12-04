export function homeChinese(online,slot){
 if(!online){try{return JSON.parse(localStorage.getItem('pokemon-adventure-save-v2-slot-'+slot)||'null')?.settings?.chineseAssistance===true;}catch{return false;}}
 try{return sessionStorage.getItem('skysprig.phrase.chinese')!=='off';}catch{return true;}
}
