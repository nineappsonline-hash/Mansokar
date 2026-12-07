"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
export type FunnelEvent = "view_model" | "view_item" | "select_item" | "add_to_cart" | "begin_checkout" | "order_submitted";
type Props = Record<string, string | number | boolean>;
declare global {
  interface Window {
    zaraz?: { track?: (name: string, data?: Props) => void };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}
/** No customer PII, order identifiers, receipts or payment data. */
export function trackCommerceEvent(event: FunnelEvent, details: Props = {}) {
  if (typeof window === "undefined") return;
  const payload = { ...details, page_path: window.location.pathname };
  try {
    if (typeof window.zaraz?.track === "function") window.zaraz.track(event, payload);
    else if (typeof window.gtag === "function") window.gtag("event", event, payload);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event, ...payload });
    window.dispatchEvent(new CustomEvent("mopc:commerce", { detail: { event, ...payload } }));
  } catch { /* Never interrupt shopping for analytics. */ }
}
export function CommerceFunnelTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    const model = pathname.match(/^\/(ar|en)\/brands\/(chevrolet|opel|mg|peugeot)\/([a-z0-9-]+)(?:\/[^/]+)?\/?$/);
    if (model) trackCommerceEvent("view_model", { locale: model[1], make: model[2], model: model[3] });
    else if (/^\/(ar|en)\/products\/[^/]+$/.test(pathname)) trackCommerceEvent("view_item");
    else if (/^\/(ar|en)\/checkout\/?$/.test(pathname)) trackCommerceEvent("begin_checkout");
  }, [pathname]);
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const link = e.target.closest<HTMLAnchorElement>('a[data-analytics="select_item"],a[data-analytics="model_to_product"]');
      if (!link) return;
      const id = link.dataset.productid || "";
      trackCommerceEvent("select_item", /^[0-9a-f-]{36}$/i.test(id) ? { product_id: id } : {});
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);
  return null;
}
