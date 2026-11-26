import {redirect} from 'next/navigation';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {DeviceAccountBoundary} from '@/modules/ParentAccess/DeviceAccountBoundary';
import {ProgressModeBoundary} from '@/modules/ServerProgress/ProgressModeBoundary';
import {serverProgressEnabled} from '@/modules/ServerProgress/policy';
import {ParentScreen,ParentForm,ParentSubmit,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentDevice({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/login?next='+encodeURIComponent(params.next));
 if(!access.active)redirect('/parents/game-access?next='+encodeURIComponent(params.next));
 const entry=(intro:string)=><ParentScreen title="帳號已確認" intro={intro} message={params.message}><div className={styles.actions}><a className={styles.button} href={params.next}>繼續遊戲</a></div><ParentForm action="logout"><ParentSubmit>切換帳號</ParentSubmit></ParentForm></ParentScreen>;
 const legacy=entry('目前家長帳號可使用這個瀏覽器的本機進度。進入遊戲後可另行啟用自動雲端存檔；載入前會比對版本，不直接覆蓋不同的進度。');
 if(serverProgressEnabled())return <ProgressModeBoundary key={access.userId} accountId={access.userId} deviceEntry={entry('連線進度依帳號分開。可以用同一個瀏覽器切換帳號，舊的本機存檔不會被讀取或搬移。')}>{legacy}</ProgressModeBoundary>;
 return <DeviceAccountBoundary userId={access.userId}>{legacy}</DeviceAccountBoundary>;
}
