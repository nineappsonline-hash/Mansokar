"use client";
import { useState } from "react";
import { privateOrderPath } from "@/lib/private-order-link";
import type { Locale } from "@/lib/catalog";

export function TrackPrivateOrder({locale}:{locale:Locale}) {
  const ar = locale === "ar";
  const [value,setValue] = useState("");
  const [invalid,setInvalid] = useState(false);
  return <form className="panel stack" onSubmit={event=>{
    event.preventDefault();
    const path = privateOrderPath(value, window.location.origin);
    if (!path) { setInvalid(true); return; }
    // A full same-origin navigation avoids prefetched private responses.
    window.location.assign(path);
  }}>
    <label htmlFor="private-order-url">{ar?"رابط طلبك الخاص":"Your private order link"}</label>
    <input id="private-order-url" type="text" inputMode="url" autoComplete="off" autoCorrect="off" spellCheck={false} dir="ltr" value={value} maxLength={500} required
      aria-invalid={invalid} aria-describedby="private-order-help" onChange={e=>{setValue(e.target.value);setInvalid(false);}} />
    <p id="private-order-help" className="muted">{ar?"الصق لينك متابعة الطلب اللي حفظته بعد الشراء. ما تبعتوش لأي حد.":"Paste the order link you saved after checkout. Keep it private."}</p>
    {invalid && <p role="alert">{ar?"اتأكد إنك نسخت رابط الطلب كامل من موبِك.":"Please check that you copied the complete MOPC order link."}</p>}
    <button type="submit" className="button">{ar?"افتح تفاصيل الطلب":"Open order details"}</button>
  </form>;
}
