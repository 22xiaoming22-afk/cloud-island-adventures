export type ConfirmableAction=()=>void|boolean|Promise<void|boolean>;
export function confirmAction(action:ConfirmableAction,notify:(message:string,purchase?:boolean)=>void,success:string,purchase?:boolean):Promise<boolean>;
