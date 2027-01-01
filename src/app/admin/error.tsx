"use client";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import styles from "./recovery.module.css";
export default function AdminError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className={styles.screen} lang="ar" dir="rtl">
      <section className={styles.card} role="alert">
        <RefreshCw size={30} />
        <h1>تعذر فتح القسم</h1>
        <p>
          جرّب تاني أو ارجع للوحة التحكم.
        </p>
        <div className={styles.actions}>
          <button type="button" onClick={() => retry()}>
            إعادة المحاولة
          </button>
          <Link href="/admin">لوحة التحكم</Link>
        </div>
      </section>
    </main>
  );
}
