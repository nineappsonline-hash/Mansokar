import { LayoutDashboard } from "lucide-react";
import styles from "./recovery.module.css";
export default function AdminLoading() {
  return (
    <main className={styles.screen} lang="ar" dir="rtl">
      <section className={styles.card} role="status" aria-live="polite">
        <LayoutDashboard size={30} />
        <h1>جاري التحميل</h1>
        <p></p>
        <div className={styles.loading} aria-hidden="true" />
      </section>
    </main>
  );
}
