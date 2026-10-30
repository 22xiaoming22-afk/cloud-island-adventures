export function needsAttackApproach(target,canReach){return !!target&&target.type==='slime'&&target.hp>0&&!canReach(target);}
export function bindAttackButton(button,canvas,request){button.onclick=()=>{canvas.focus();request();};}
// The newest choice wins, but it is applied only after the current move ends.
export function createEquipmentQueue(busy,apply){let pending=null;return{request(id){if(busy()){pending=id;return false;}pending=null;apply(id);return true;},flush(){if(pending===null||busy())return false;const id=pending;pending=null;apply(id);return true;}};}
export function isGameplaySpace(event){return (event.key===' '||event.code==='Space')&&!event.repeat&&!event.target?.closest?.('input,select,textarea,[contenteditable="true"],audio');}
