"use client";

import { useEffect, useState } from "react";
import styles from "./payment-status.module.css";
import type { Locale } from "@/lib/catalog";
import { statusLabel } from "@/lib/i18n";
import {
  isManualPayment,
  paymentMethodLabel,
  type PaymentMethod,
} from "@/lib/payments";

export function PaymentStatus({
  token,
  locale,
  initialStatus,
  initialPaymentStatus,
  method,
}: {
  token: string;
  locale: Locale;
  initialStatus: string;
  initialPaymentStatus: string;
  method: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState(initialPaymentStatus);
  const ar = locale === "ar";
  const paymentMethod = method as PaymentMethod | null;

  useEffect(() => {
    if (
      paymentStatus !== "pending" ||
      !["card", "installments"].includes(method ?? "")
    )
      return;
    let active = true;
    const load = async () => {
      const response = await fetch(
        `/api/order-status?token=${encodeURIComponent(token)}`,
        { cache: "no-store" },
      ).catch(() => null);
      if (!response?.ok || !active) return;
      const data = await response.json();
      if (!active) return;
      setStatus(data.status);
      setPaymentStatus(data.payment_status);
    };
    const timer = window.setInterval(load, 3000);
    load();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [method, paymentStatus, token]);

  return (
    <div className={styles.status} aria-live="polite">
      <div className={styles.grid}>
        <div className={styles.cell}>
          <span>{ar ? "حالة الطلب" : "Order status"}</span>
          <strong>{statusLabel(status, locale)}</strong>
        </div>
        <div className={styles.cell}>
          <span>{ar ? "حالة الدفع" : "Payment status"}</span>
          <strong>{statusLabel(paymentStatus, locale)}</strong>
        </div>
      </div>
      {method && (
        <div className={styles.method}>
          <span>{ar ? "طريقة الدفع" : "Payment method"}</span>
          <b>{paymentMethodLabel(paymentMethod, locale)}</b>
        </div>
      )}
      {paymentMethod === "cod" && paymentStatus === "unpaid" && (
        <p className={styles.note}>
          {ar
            ? "الدفع نقدًا عند استلام طلبك."
            : "Pay in cash when your order arrives."}
        </p>
      )}
      {isManualPayment(paymentMethod as PaymentMethod) &&
        paymentStatus === "failed" && (
          <p className={`${styles.note} ${styles.error}`}>
            {ar
              ? "لم يتم اعتماد إيصال التحويل."
              : "The transfer receipt was not approved."}
          </p>
        )}
      {["card", "installments"].includes(method ?? "") &&
        paymentStatus === "pending" && (
          <p className={styles.note}>
            {ar
              ? "جارٍ التحقق من الدفع. سيتم تحديث الحالة تلقائيًا."
              : "Verifying payment. This status will update automatically."}
          </p>
        )}
    </div>
  );
}
