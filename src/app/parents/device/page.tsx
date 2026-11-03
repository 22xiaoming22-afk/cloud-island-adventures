import {redirect} from 'next/navigation';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {DeviceAccountBoundary} from '@/modules/ParentAccess/DeviceAccountBoundary';
import {ParentScreen,ParentForm,ParentSubmit,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentDevice({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/login?next='+encodeURIComponent(params.next));
 if(!access.active)redirect('/parents/invite?next='+encodeURIComponent(params.next));
 return <DeviceAccountBoundary userId={access.userId}><ParentScreen title="這個裝置已確認" intro="目前家長帳號可使用這個瀏覽器的本機進度。進入遊戲後可另行啟用自動雲端存檔；載入前會比對版本，不直接覆蓋不同的進度。" message={params.message}><div className={styles.actions}><a className={styles.button} href={params.next}>繼續遊戲</a></div><ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm></ParentScreen></DeviceAccountBoundary>;
}
