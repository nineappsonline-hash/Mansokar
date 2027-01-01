"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminInventoryEditor({
  productId,
  quantity,
  threshold,
}: {
  productId: string;
  quantity: number | null;
  threshold: number;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(quantity === null ? "" : String(quantity));
  const [limit, setLimit] = useState(String(threshold));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/inventory", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          quantity: qty.trim() === "" ? null : Number(qty),
          threshold: Number(limit),
          expectedQuantity: quantity,
          expectedThreshold: threshold,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "تعذّر حفظ الكمية");
      setMessage("تم الحفظ");
      router.refresh();
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "تعذّر الحفظ");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="mopc-inventory-edit"
      style={{ alignItems: "flex-end" }}
      onSubmit={save}
    >
      <label title="سيبها فاضية لو لم يتم جرد الكمية بعد">
        <span className="inventory-label">الكمية</span>
        <input
          type="number"
          aria-label="الكمية الفعلية"
          min="0"
          max="10000000"
          step="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="غير محدد"
        />
      </label>
      <label>
        <span className="inventory-label">حد التنبيه</span>
        <input
          type="number"
          aria-label="حد تنبيه المخزون"
          min="0"
          max="1000000"
          step="1"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          required
        />
      </label>
      <button type="submit" disabled={busy}>
        {busy ? "حفظ..." : "حفظ"}
      </button>
      {message && (
        <span
          role={failed ? "alert" : "status"}
          className="mopc-inventory-message"
          style={{ color: failed ? "var(--danger)" : "var(--success)" }}
        >
          {message}
        </span>
      )}
    </form>
  );
}
