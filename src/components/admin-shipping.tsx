"use client";
import styles from "./admin-operations.module.css";
import { useState } from "react";
import { ApiForm } from "./forms";
import { shippingWindow } from "@/lib/shipping";
export function ShippingRateEditor({
  initial,
}: {
  initial: Record<string, any>;
}) {
  const [rate, setRate] = useState(
    initial.amount == null ? "" : String(initial.amount / 100),
  );
  const [enabled, setEnabled] = useState(Boolean(initial.enabled));
  const [name, setName] = useState(initial.name ?? "");
  const amount = rate.trim() === "" ? null : Math.round(Number(rate) * 100);
  return (
    <section className={`panel stack ${styles.formPanel}`} dir="rtl" lang="ar">
      <h2>
        {initial.service_type === "express"
          ? "شحن سريع"
          : "شحن عادي"}{" "}
        · {initial.governorate}
      </h2>
      <p>
        {shippingWindow(initial as any, "ar") ||
          "مدة الشحن غير مؤكدة"}
      </p>
      <ApiForm
        action="admin-shipping"
        label="حفظ سعر الشحن"
        extra={{ json: JSON.stringify({ ...initial, name, enabled, amount }) }}
        disabled={enabled && amount === null}
      >
        <label>
          منطقة التوصيل
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label>
          سعر الشحن بالجنيه (فارغ = غير محدد)
          <input
            type="number"
            min="0"
            step="0.01"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          تفعيل طريقة الشحن
        </label>
        <p className="muted">
          صفر = شحن مجاني. السعر غير المحدد أو الخيار المعطّل لا يظهر عند الدفع.
        </p>
      </ApiForm>
    </section>
  );
}
export function FreeShippingEditor({ amount }: { amount: number | null }) {
  const [value, setValue] = useState(
    amount == null ? "" : String(amount / 100),
  );
  return (
    <section className={`panel stack ${styles.formPanel}`} dir="rtl" lang="ar">
      <h2>الحد الأدنى للشحن المجاني</h2>
      <ApiForm
        action="admin-free-shipping"
        label="حفظ الحد الأدنى"
        extra={{
          json: JSON.stringify({
            free_shipping_threshold:
              value === "" ? null : Math.round(Number(value) * 100),
          }),
        }}
      >
        <label>
          حد الطلب بالجنيه (فارغ = تعطيل)
          <input
            type="number"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <p className="muted">
          الشحن المجاني ينطبق على كل الطرق المتاحة، بما فيها الشحن السريع.
        </p>
      </ApiForm>
    </section>
  );
}
