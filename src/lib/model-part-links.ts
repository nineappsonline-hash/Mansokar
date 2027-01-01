import type { Locale, Product } from "./catalog";
import { eligibleProduct } from "./seo-policy";
import { publicProductSlug } from "./public-product";


/**
 * Time-limited, first-party Search Console observations (web search,
 * 2026-11-07 to 2026-12-04). These are tiny samples, not demand forecasts.
 * Only used to order already-linked catalog products, never create fitment.
 * Expire automatically until a fresh verified snapshot is supplied.
 */
export const GSC_PART_REFERENCE_WINDOW_END = "2027-02-02";
const gscPartImpressions = new Map<string, number>([
  ["23762061", 14],
  ["23632160", 10],
  ["23753349", 10],
  ["23618250", 9],
  ["23731594", 6],
  ["23186422", 6],
  ["1693580680", 4],
]);
// Dec 1–28 Search Console observed impressions, not a demand estimate.
const januaryPartImpressions = new Map<string, number>([
  ["23632160", 47], ["23762061", 18], ["23731594", 13], ["55559352", 4],
]);
function gscReferenceImpressions(part: Product, now: Date): number {
  if (!Number.isFinite(now.getTime()) ||
      now.toISOString().slice(0, 10) > GSC_PART_REFERENCE_WINDOW_END) return 0;
  const reference = part.partNumber.trim().toUpperCase().replace(/^OP[- ]/, "");
  return (now.toISOString().slice(0, 10) >= "2027-01-01"
    ? januaryPartImpressions : gscPartImpressions).get(reference) ?? 0;
}

export type ModelPartLink = {
  href: string;
  label: string;
  number: string;
  /** Verified EGP listing price; absent for free/unknown-price items. */
  price?: number;
  /** Original price only when there is a genuine lower current sale. */
  originalPrice?: number;
  orderable: boolean;
};

/**
 * Crawlable model-to-product anchors backed exclusively by the products
 * actually returned by the model's current catalog query. We never infer
 * fitment from a name or create links to unpublished/untranslated entries.
 */
export function modelPartLinks(
  products: Product[],
  locale: Locale,
  limit = 6,
  now = new Date(),
): ModelPartLink[] {
  if (!Number.isSafeInteger(limit) || limit <= 0) return [];
  const links: ModelPartLink[] = [];
  const seen = new Set<string>();
  // Stable sorting retains the catalog order for unobserved part numbers.
  const ranked = [...products].sort((a, b) =>
    gscReferenceImpressions(b, now) - gscReferenceImpressions(a, now),
  );
  for (const part of ranked) {
    if (!eligibleProduct(part, locale)) continue;
    const number = part.partNumber?.trim();
    const name = part.name[locale]?.trim();
    if (!number || !name) continue;
    const slug = publicProductSlug(part);
    const href = `/${locale}/products/${slug}`;
    if (seen.has(href)) continue;
    seen.add(href);
    const listedPrice = Number.isFinite(part.price) && part.price > 0
      ? part.price : undefined;
    const realSale = listedPrice !== undefined && part.sale !== null &&
      Number.isFinite(part.sale) && part.sale > 0 && part.sale < listedPrice
      ? part.sale : undefined;
    links.push({
      href,
      label: `${name} · ${part.manufacturer} · ${number}`,
      number,
      price: realSale ?? listedPrice,
      originalPrice: realSale !== undefined ? listedPrice : undefined,
      orderable: Boolean(part.orderable && (realSale ?? listedPrice) !== undefined),
    });
    if (links.length >= limit) break;
  }
  return links;
}
