// Explicit save-free tour only. Uses the real act/render path, never child saves.
export function mountAttackAimPreview(doc,attack){
 const panel=doc.createElement('div');panel.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10000;background:#fff9e8;color:#234536;padding:12px;border-radius:16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:95vw';
 const label=doc.createElement('span');label.textContent='Attack aim · no save';panel.append(label);
 const weapon=doc.createElement('select');weapon.setAttribute('aria-label','Preview weapon');
 for(const [id,name]of [['cloud-trident','Trident'],['practice','Sword'],['snow-crystal-wand','Wand']]){const option=doc.createElement('option');option.value=id;option.textContent=name;weapon.append(option);}panel.append(weapon);
 const freezeLabel=doc.createElement('label'),freeze=doc.createElement('input');freeze.type='checkbox';freeze.checked=true;freeze.setAttribute('aria-label','Freeze attack pose');freezeLabel.append(freeze,' Freeze pose');panel.append(freezeLabel);
 for(const [direction,name]of [['right','Right'],['back','Up'],['left','Left'],['front','Down']]){const button=doc.createElement('button');button.textContent='Attack '+name;button.onclick=()=>attack({direction,weapon:weapon.value,freeze:freeze.checked});panel.append(button);}
 doc.body.append(panel);
}
