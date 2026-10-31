import {redirect} from 'next/navigation';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {DeviceAccountBoundary} from '@/modules/ParentAccess/DeviceAccountBoundary';
import {ParentScreen,ParentForm,ParentSubmit,parentPageParams,type ParentSearchParams} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentDevice({searchParams}:{searchParams:ParentSearchParams}){
 const [access,params]=await Promise.all([getParentAccess(),parentPageParams(searchParams)]);
 if(!access.configured)redirect('/parents/setup');
 if(!access.userId)redirect('/parents/login?next='+encodeURIComponent(params.next));
 if(!access.active)redirect('/parents/invite?next='+encodeURIComponent(params.next));
 return <DeviceAccountBoundary userId={access.userId}><ParentScreen title="這個裝置已確認" intro="目前家長帳號可使用這個瀏覽器的本機進度。帳號不會將進度同步到其他裝置。" message={params.message}><div className={styles.actions}><a className={styles.button} href={params.next}>繼續遊戲</a></div><ParentForm action="logout"><ParentSubmit>登出家長帳號</ParentSubmit></ParentForm></ParentScreen></DeviceAccountBoundary>;
}
