// Wire representation only: never a save format or a source of authority.
// Array indices are stable only while lengths match; inserts/removals replace
// the whole array. Old clients continue receiving complete checkpoints.
const object=v=>v!==null&&typeof v==='object';
const forbidden=k=>['__proto__','prototype','constructor'].includes(k);
const json=v=>JSON.parse(JSON.stringify(v));
const MAX_OPS=4096,MAX_DEPTH=24;
export function makeWorldDelta(before,after,baseRevision){
 if(!before||!Number.isSafeInteger(baseRevision)||baseRevision<1)return null;
 const ops=[];let valid=true;
 function walk(a,b,path){
  if(!valid||a===b)return;
  if(path.length>MAX_DEPTH||ops.length>=MAX_OPS){valid=false;return;}
  const sameKind=object(a)&&object(b)&&Array.isArray(a)===Array.isArray(b);
  if(!sameKind||Array.isArray(a)&&a.length!==b.length){ops.push([path,b]);return;}
  for(const key of Object.keys(a)){
   if(forbidden(key)){valid=false;return;}
   if(!Object.hasOwn(b,key))ops.push([path.concat(key)]);
  }
  for(const key of Object.keys(b)){
   if(forbidden(key)){valid=false;return;}
   if(!Object.hasOwn(a,key))ops.push([path.concat(key),b[key]]);
   else walk(a[key],b[key],path.concat(key));
  }
 }
 const next=json(after);walk(json(before),next,[]);
 if(!valid||ops.length>MAX_OPS)return null;
 const delta={format:'world-delta-v1',baseRevision,ops};
 return JSON.stringify(delta).length<JSON.stringify(next).length*.8?delta:null;
}
export function applyWorldDelta(before,delta,revision){
 if(!before||delta?.format!=='world-delta-v1'||delta.baseRevision!==revision||!Array.isArray(delta.ops)||delta.ops.length>MAX_OPS)throw Error('invalid_delta');
 let result=structuredClone(before);
 for(const op of delta.ops){
  if(!Array.isArray(op)||![1,2].includes(op.length)||!Array.isArray(op[0])||op[0].length>MAX_DEPTH||op[0].some(k=>typeof k!=='string'||forbidden(k)))throw Error('invalid_delta');
  const [path,value]=op;
  if(!path.length){if(op.length!==2)throw Error('invalid_delta');result=structuredClone(value);continue;}
  let target=result;
  for(const key of path.slice(0,-1)){if(!object(target)||!Object.hasOwn(target,key))throw Error('invalid_delta');target=target[key];}
  const key=path.at(-1);
  if(!object(target)||Array.isArray(target)&&(!/^(0|[1-9]\d*)$/.test(key)||Number(key)>=target.length||op.length!==2))throw Error('invalid_delta');
  if(op.length===1){if(!Object.hasOwn(target,key))throw Error('invalid_delta');delete target[key];}
  else target[key]=structuredClone(value);
 }
 return result;
}
