import {getParentAccess} from '@/modules/ParentAccess/server';
import {ParentScreen,ParentLinks} from '@/modules/ParentAccess/ParentForm';
import styles from '@/modules/ParentAccess/ParentForm.module.css';
export default async function ParentSetup(){const access=await getParentAccess();return <ParentScreen title="家長入口設定" intro={access.configured?'家長帳號服務已連接。請完成信箱驗證、登入與邀請兌換，再確認本機裝置。':'家長帳號服務尚未連接。現在不需要填入假帳號、假金鑰或孩子資料。'}><ol className={styles.steps}><li>由管理者連接家長帳號服務，設定站台網址與驗證郵件。</li><li>家長以自己的電子郵件註冊，並完成信箱驗證。</li><li>登入後兌換有效邀請，再確認此瀏覽器的本機進度歸屬。</li></ol><p>帳號只用來管理存取權。孩子進度仍留在瀏覽器；兒童即時語音與相關資料處理條件尚未開放。</p><ParentLinks><a href="/parents/login">家長登入</a><a href="/parents/signup">建立家長帳號</a></ParentLinks></ParentScreen>;}
