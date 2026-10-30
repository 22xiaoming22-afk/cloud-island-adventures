export const MODEL_AFTER_ERRORS=3;
export function meaningfulAttempt(text:unknown){return typeof text==='string'&&!!text.trim()&&!/^(?:\[?inaudible\]?|\(?silence\)?|\.{1,3})$/i.test(text.trim());}
export function modelAfterErrors(count:number,correct:boolean,heard:unknown){return !correct&&meaningfulAttempt(heard)&&count>=MODEL_AFTER_ERRORS;}
export function repeatEvaluation(model:string){return model?` This is a supported follow-along attempt. The authored example was ${JSON.stringify(model)}. Evaluate the child's actual speech against the original communication goal. Accept understandable repetition or an equivalent relevant short answer. Do not accept silence, unrelated speech, or merely listening. Never mark this as independent mastery.`:'';}
