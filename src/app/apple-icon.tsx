
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ImageResponse} from 'next/og';

export const runtime='nodejs';
export const size={width:180,height:180};
export const contentType='image/png';

export default function AppleIcon(){
 const source='data:image/svg+xml;base64,'+readFileSync(join(process.cwd(),'public/assets/brand/skysprig-mark.svg')).toString('base64');
 // Fixed local vector mark; no font, account data or remote asset requests.
 return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',alignItems:'center',justifyContent:'center',background:'#0b1110'}}><img src={source} alt="" width={164} height={164}/></div>,{...size,fonts:[]});
}
