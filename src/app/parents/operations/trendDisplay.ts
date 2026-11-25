/** Integer ticks for counts and elapsed seconds. Missing data never becomes zero. */
export function trendTicks(values:readonly (number|null)[]){
 const numbers=values.filter((value):value is number=>value!==null);
 if(!numbers.length)return [];
 const peak=Math.max(1,...numbers);
 const rough=Math.max(1,peak/4);
 const magnitude=10**Math.floor(Math.log10(rough));
 const step=([1,2,5,10].find(n=>n*magnitude>=rough)??10)*magnitude;
 return Array.from({length:Math.ceil(peak/step)+1},(_,index)=>index*step);
}

/** Dates come from the report as Taipei calendar days, without a UTC conversion. */
export function periodLabel(start:string,end:string){
 const short=(date:string)=>date.slice(5).replace('-','/');
 return start===end?short(start):short(start)+'–'+short(end);
}
