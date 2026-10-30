import {GAME_ICON_ALIASES,gameIconURL,splitGameIcons} from './gameIcons.mjs';
// Vanilla island UI only. React renders GameIcon explicitly in the main app.
// Process changed text nodes, never scan the canvas or poll from the game loop.
export function decorateGameText(node){
 if(node.nodeType!==3||!node.parentElement||node.parentElement.closest('script,style,textarea,option,[data-ui-icon],pre,code'))return;
 const text=node.nodeValue;if(!text||!/[\p{Extended_Pictographic}♥♡☯♧✧◇☾]/u.test(text))return;
 const parts=splitGameIcons(text);if(!parts.some(p=>p.icon))return;
 const fragment=document.createDocumentFragment(),onlyIcon=!parts.some(p=>!p.icon&&p.text.trim());
 for(const part of parts){if(!part.icon){fragment.append(document.createTextNode(part.text));continue;}const icon=document.createElement('span');icon.className='game-art-icon';icon.dataset.uiIcon=part.icon;icon.style.backgroundImage=`url("${gameIconURL(part.icon)}")`;if(onlyIcon&&!node.parentElement.hasAttribute('aria-label')){icon.setAttribute('role','img');icon.setAttribute('aria-label',part.icon);}else icon.setAttribute('aria-hidden','true');fragment.append(icon);}
 node.replaceWith(fragment);
}
export function mountJadeUI(root=document.body){
 const visit=node=>{if(node.nodeType===3){decorateGameText(node);return;}if(node.nodeType!==1||node.closest?.('[data-ui-icon],script,style,textarea,option,pre,code'))return;const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);const text=[];while(walker.nextNode())text.push(walker.currentNode);text.forEach(decorateGameText);};
 visit(root);
 const observer=new MutationObserver(records=>{const changed=new Set();for(const record of records){if(record.type==='characterData')changed.add(record.target);else for(const node of record.addedNodes)changed.add(node);}for(const node of changed)if(node.isConnected)visit(node);});
 observer.observe(root,{subtree:true,childList:true,characterData:true});
 window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 return()=>observer.disconnect();
}
export const decoratedGlyphCount=Object.keys(GAME_ICON_ALIASES).length;
