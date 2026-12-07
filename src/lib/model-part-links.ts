import type { Locale, Product } from "./catalog";
import { eligibleProduct } from "./seo-policy";
import { publicProductSlug } from "./public-product";

export type ModelPartLink = {
  href: string;
  label: string;
  number: string;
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
): ModelPartLink[] {
  if (!Number.isSafeInteger(limit) || limit <= 0) return [];
  const links: ModelPartLink[] = [];
  const seen = new Set<string>();
  for (const part of products) {
    if (!eligibleProduct(part, locale)) continue;
    const number = part.partNumber?.trim();
    const name = part.name[locale]?.trim();
    if (!number || !name) continue;
    const slug = publicProductSlug(part);
    const href = `/${locale}/products/${slug}`;
    if (seen.has(href)) continue;
    seen.add(href);
    links.push({
      href,
      label: `${name} · ${part.manufacturer} · ${number}`,
      number,
    });
    if (links.length >= limit) break;
  }
  return links;
}
