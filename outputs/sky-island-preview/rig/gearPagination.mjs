// Presentation only. Filtering always searches the complete owned inventory.
export function gearPage(items,category='all',search='',limit=24){
 const query=search.trim().toLowerCase(),matches=items.filter(i=>(category==='all'||i.category===category)&&i.name.toLowerCase().includes(query));
 const size=Number.isSafeInteger(limit)&&limit>0?limit:24;
 return{items:matches.slice(0,size),total:matches.length,hasMore:matches.length>size};
}
