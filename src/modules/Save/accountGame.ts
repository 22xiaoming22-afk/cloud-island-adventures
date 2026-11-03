/** Account worlds always use the original first save key. Never remap old files into it. */
export const isAccountGame=()=>typeof document!=='undefined'&&document.documentElement?.dataset?.accountGame==='single';
