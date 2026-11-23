import {connectedHomes} from '../house-layout.mjs';

// Select only the actions this tile supports. A saved door is the anchor of
// its whole home, including on old saves with partially connected roofs.
export function describeBuildSelection(world,key){
 const tile=world.tiles.get(key);if(!tile)return null;
 const home=tile.floor?connectedHomes(world).find(item=>item.group.includes(key)):null;
 return {layers:Object.keys(tile),whole:!!home||!!(tile.floor&&tile.roof),moveKey:home?.id??key,canMove:!!tile.floor,canTurn:tile.wall!==undefined||!!tile.gate};
}

export function mountBuildingEditor(){
 const panel=document.createElement('section');
 panel.className='construction-editor build-edit-context';panel.hidden=true;panel.setAttribute('aria-label','Building actions');
 panel.innerHTML='<button type="button" class="build-edit-close" data-edit="close" aria-label="Close building tools">×</button><h3></h3><div class="edit-buttons"><button type="button" data-edit="move"></button><button type="button" data-edit="turn">↻ Turn</button><button type="button" data-edit="remove">✕ Remove</button></div><div class="build-remove-layer" hidden><label>Which piece? <select aria-label="Piece to remove"></select></label><button type="button" data-edit="remove-layer">Continue</button></div>';
 document.querySelector('.stage').append(panel);
 const heading=panel.querySelector('h3'),move=panel.querySelector('[data-edit="move"]'),turn=panel.querySelector('[data-edit="turn"]'),layers=panel.querySelector('.build-remove-layer'),select=layers.querySelector('select');
 return {panel,
  show(selection){
   panel.hidden=false;layers.hidden=true;
   heading.textContent=selection.whole?'Your home':'Building piece';
   move.hidden=!selection.canMove;move.textContent=selection.whole?'↗ Move home':'↗ Move piece';
   turn.hidden=!selection.canTurn;
  },
  close(){panel.hidden=true;layers.hidden=true;},
  removalLayer(selection,choosingLayer){
   if(choosingLayer)return selection.layers.includes(select.value)?select.value:null;
   if(selection.layers.length===1)return selection.layers[0];
   select.replaceChildren(...selection.layers.map(name=>new Option(name[0].toUpperCase()+name.slice(1),name)));
   layers.hidden=false;select.focus();return null;
  },
 };
}

export function mountBuildingConfirmation(){
 const dialog=document.createElement('dialog');dialog.className='world-build-confirm';
 dialog.setAttribute('aria-labelledby','world-build-prompt');
 dialog.innerHTML='<h2 id="world-build-prompt"></h2><div class="world-build-choices"><button type="button" data-confirm><span aria-hidden="true">✓</span> Yes</button><button type="button" data-cancel autofocus><span aria-hidden="true">✕</span> No</button></div>';
 document.body.append(dialog);
 let accept,cancel;
 function close(){accept=cancel=null;if(dialog.open)dialog.close();}
 function decline(){const action=cancel;close();action?.();}
 dialog.addEventListener('cancel',event=>{event.preventDefault();decline();});
 dialog.querySelector('[data-cancel]').onclick=decline;
 dialog.querySelector('[data-confirm]').onclick=()=>accept?.();
 return {
  show(question,onYes,onNo){accept=onYes;cancel=onNo;dialog.querySelector('h2').textContent=question;if(!dialog.open)dialog.showModal();},
  close,active:()=>dialog.open,destroy:()=>dialog.remove(),
 };
}
