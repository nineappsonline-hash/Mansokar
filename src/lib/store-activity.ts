import { z } from "zod";
export const activitySources = ["organic","ai_referral","referral","direct","unknown"] as const;
export type ActivitySource = typeof activitySources[number];
export const activitySourceInput = z.enum(activitySources);
export const activityEvents = ["page_view","view_item","select_item","add_to_cart","begin_checkout","search","part_request","add_shipping_info","add_payment_info","vehicle_selected","compatibility_checked","compatibility_confirmed","part_number_searched","request_part_submitted"] as const;
export const activityInput = z.object({
  event: z.enum(activityEvents),
  source: activitySourceInput,
  locale: z.enum(["ar","en"]),
  page: z.enum(["home","brand","model","product","guide","catalog","checkout","other"]),
}).strict();
export type ActivityInput = z.infer<typeof activityInput>;
export function sourceFromReferrer(referrer:string, host:string): ActivitySource {
  if (!referrer) return "direct";
  try {
    const hostname=new URL(referrer).hostname.toLowerCase();
    if (hostname === host || ["mopc.store","www.mopc.store"].includes(hostname)) return "direct";
    if (/(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|copilot\.microsoft\.com|gemini\.google\.com)$/.test(hostname)) return "ai_referral";
    if (/(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|bing\.com|duckduckgo\.com|yahoo\.com)$/.test(hostname)) return "organic";
    return "referral";
  } catch {return "unknown";}
}
export function activityPage(pathname:string): ActivityInput["page"] | null {
  const seg=pathname.split("/").filter(Boolean);
  if (!["ar","en"].includes(seg[0])) return null;
  if (["order","track-order","account","garage","auth","favorites","compare"].includes(seg[1])) return null;
  if (!seg[1]) return "home";
  if (seg[1]==="brands") return seg.length>=4?"model":"brand";
  const map={products:"product",guides:"guide",catalog:"catalog",checkout:"checkout"} as const;
  return map[seg[1] as keyof typeof map] ?? "other";
}
export const activityConsentCookie="mopc-activity-consent";
export const activitySourceKey="mopc-activity-source";
