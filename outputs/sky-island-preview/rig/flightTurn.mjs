const directions=['front','left','back','right'];

// A target may be behind the rider. Play the existing profile and facing
// cels before the first attack cel; no resize, blend or guessed in-between.
export function flightTurnFrame(from,to,face,progress,reduced=false){
 const start=directions.indexOf(from),end=directions.indexOf(to);
 if(reduced||start<0||end<0||start===end)return {facing:to,progress,turning:false};
 const opposite=(start-end+4)%4===2,lead=opposite?.19:.10;
 if(progress<lead){
  const side=opposite&&progress<.09
   ? start%2===0?(face<0?'left':'right'):'front'
   : to;
  return {facing:side,progress:0,turning:true};
 }
 return {facing:to,progress:(progress-lead)/(1-lead),turning:false};
}
