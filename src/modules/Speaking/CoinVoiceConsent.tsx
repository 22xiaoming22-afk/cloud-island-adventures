'use client';

export function CoinVoiceConsent({pending,onAgree}:{pending:boolean;onAgree:()=>void}){
 return <label lang="zh-Hant" style={{display:'flex',alignItems:'center',gap:10,minHeight:44,cursor:'pointer'}}>
  <input type="checkbox" checked={pending} disabled={pending} onChange={event=>{if(event.currentTarget.checked)onAgree();}}/>
  同意將這段回答送交 OpenAI 判題。
 </label>;
}
