"use client";
import { activityConsentCookie,activityPage } from "@/lib/store-activity";
export type FunnelEvent = "view_model" | "view_item" | "select_item" | "add_to_cart" | "begin_checkout" | "order_submitted";
type Props = Record<string, string | number | boolean>;
// Retain the call interface, but never send to external analytics or include
// private URL, order identifiers, product IDs or other event properties.
export function trackCommerceEvent(event:FunnelEvent,_details:Props={}) {
  if (typeof window==="undefined" || !activityPage(location.pathname)) return;
  try {
    if(localStorage.getItem(activityConsentCookie)!=="yes") return;
    if(event==="add_to_cart") window.dispatchEvent(new CustomEvent("analytics-event",{detail:{event}}));
  } catch { /* Never interrupt the store. */ }
}
// Kept exported for compatibility; the single consent-gated Analytics handles pages.
export function CommerceFunnelTracker() { return null; }
