"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, LockKeyhole } from "lucide-react";
import type { Locale } from "@/lib/catalog";
import styles from "./order-confirmation.module.css";

export function SaveOrderLink({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [manualLink, setManualLink] = useState("");
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state === "manual") {
      field.current?.focus();
      field.current?.select();
    }
  }, [state]);

  async function copyLink() {
    // The confirmation token is a private credential. Keep it on the device
    // and omit any query strings or fragments unrelated to the order.
    const link = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(link);
      setManualLink("");
      setState("copied");
    } catch {
      setManualLink(link);
      setState("manual");
    }
  }

  return (
    <section className={styles.saveLink} aria-labelledby="save-order-heading">
      <div className={styles.saveLinkIntro}>
        <LockKeyhole size={20} aria-hidden="true" />
        <div>
          <h2 id="save-order-heading">
            {ar ? "احتفظ برابط طلبك الخاص" : "Save your private order link"}
          </h2>
          <p>
            {ar
              ? "ارجع له لمتابعة الطلب وتقييم تجربتك بعد الاستلام، حتى من غير حساب أو إيميل. ما تشاركش الرابط مع حد."
              : "Return to track your order and leave feedback after delivery, even without an account or email. Do not share this link."}
          </p>
        </div>
      </div>
      <div className={styles.saveLinkActions}>
        <button type="button" className={styles.copyLink} onClick={copyLink}>
          {state === "copied" ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <Copy size={18} aria-hidden="true" />
          )}
          {ar ? "نسخ رابط الطلب الخاص" : "Copy private order link"}
        </button>
        <p role="status" aria-live="polite" className={styles.copyStatus}>
          {state === "copied"
            ? ar
              ? "تم نسخ الرابط. احفظه في مكان خاص."
              : "Link copied. Save it somewhere private."
            : state === "manual"
              ? ar
                ? "انسخ الرابط يدويًا من الخانة بالأسفل."
                : "Copy the link manually from the field below."
              : ""}
        </p>
        {state === "manual" && (
          <input
            ref={field}
            className={styles.manualLink}
            dir="ltr"
            type="text"
            readOnly
            autoComplete="off"
            spellCheck={false}
            aria-label={
              ar
                ? "رابط الطلب الخاص للنسخ اليدوي"
                : "Private order link for manual copying"
            }
            value={manualLink}
            onFocus={(event) => event.currentTarget.select()}
          />
        )}
        <noscript>
          <p>
            {ar
              ? "احفظ عنوان الصفحة من شريط المتصفح."
              : "Save the page address from your browser's address bar."}
          </p>
        </noscript>
      </div>
    </section>
  );
}
