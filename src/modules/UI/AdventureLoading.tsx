import styles from './AdventureLoading.module.css';
export function AdventureLoading(){
 return <div className={styles.wait} role="status" aria-label="Loading adventure"><progress aria-label="Opening adventure"/></div>;
}
