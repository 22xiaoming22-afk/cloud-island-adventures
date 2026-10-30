// Strength-two covering array: every pair of selections in different slots
// occurs. This is not a claim to render billions of Cartesian combinations.
export function equipmentPairs(groups){
 const entries=Object.entries(groups),prime=53;
 if(entries.length>prime||entries.some(([,items])=>!items.length||items.length>prime))throw Error('Coverage exceeds the 53-choice design.');
 const rows=[];for(let a=0;a<prime;a++)for(let b=0;b<prime;b++)rows.push(Object.fromEntries(entries.map(([slot,items],index)=>[slot,items[(index===0?a:b+(index-1)*a)%prime%items.length]])));
 return rows;
}
