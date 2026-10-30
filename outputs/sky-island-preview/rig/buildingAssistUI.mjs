import {legacyBuildingIssues} from './buildingSafety.mjs';

export function mountBuildingAssist(panel,{confirm,cancel,move,choose,turn,repair}){
 const bar=document.createElement('section');bar.className='build-confirm';bar.hidden=true;bar.setAttribute('aria-label','Check your building');
 const status=document.createElement('p');status.setAttribute('role','status');
 const yes=document.createElement('button');yes.className='build-confirm-yes';yes.textContent='✓ Place here';yes.onclick=confirm;
 const no=document.createElement('button');no.textContent='✕ Cancel';no.onclick=cancel;bar.append(status,yes,no);panel.prepend(bar);
 const quick=document.createElement('div');quick.className='build-simple-actions';
 for(const[label,action]of [['⌂ Choose a home',choose],['↻ Turn',turn],['↗ Move home',move]]){const b=document.createElement('button');b.textContent=label;b.onclick=action;quick.append(b);}panel.querySelector('h3').after(quick);
 const warning=document.createElement('section');warning.className='build-repair';warning.hidden=true;const text=document.createElement('p');text.setAttribute('role','status');const go=document.createElement('button');go.textContent='↗ Move it for free';warning.append(text,go);panel.append(warning);
 let issueKey='',issues=[];
 return {
  pending(item){bar.hidden=!item;if(!item)return;yes.disabled=!item.ok;yes.textContent=item.move?'✓ Move here':'✓ Place here';status.textContent=item.ok?'Looks good? Tap the check mark.':item.message;bar.dataset.valid=String(item.ok);},
  update(s){const signature=JSON.stringify([...s.tiles]);if(signature!==issueKey){issueKey=signature;issues=legacyBuildingIssues(s);}warning.hidden=!issues.length;if(issues.length){text.textContent=`${issues.length} building${issues.length===1?'':'s'} need more space. Nothing will be removed.`;go.onclick=()=>repair(issues[0]);}return issues;},
 };
}
