import type { Product } from "./catalog";
import { readApplications } from "./product-applications";
import { publicProduct, publicProductSlug } from "./public-product";
import { productSearchCopy } from "./product-seo";
import { eligibleProduct, productQualityIssues } from "./seo-policy";
import { countryOfOrigin } from "./product-specifications";
/**
 * Prioritize actionable catalog gaps without treating this score as a
 * search-engine ranking, demand estimate, or proof of fitment.
 */
export function seoRemediationPriority(input: {
  status: string;
  demo: boolean;
  eligibleAr: boolean;
  issues: string[];
}) {
  if (input.demo || input.status !== "published") return "P3" as const;
  const critical = new Set([
    "missing_arabic_name", "missing_mpn", "invalid_price",
    "missing_photos", "unknown_compatibility",
  ]);
  if (!input.eligibleAr || input.issues.some((issue) => critical.has(issue)))
    return "P1" as const;
  const important = new Set([
    "missing_english_translation", "duplicate_title",
    "mpn_collision_review", "unknown_stock",
  ]);
  if (input.issues.some((issue) => important.has(issue))) return "P2" as const;
  return "P3" as const;
}
export function seoHealthRows(
  products: Product[],
  images: { product_id: string }[],
  fitments: { product_id: string }[],
  modelIds: string[],
  base: string,
) {
  const titles = new Map<string, number>(),
    mpns = new Map<string, number>();
  // Index related records once; the admin audit can contain thousands of SKUs.
  const photosByProduct = new Map<string, number>();
  for (const image of images) {
    photosByProduct.set(image.product_id, (photosByProduct.get(image.product_id) ?? 0) + 1);
  }
  const fittedProducts = new Set(fitments.map((f) => f.product_id));
  const knownModels = new Set(modelIds);
  for (const p of products) {
    const title = p.name.ar.trim().toLowerCase();
    titles.set(title, (titles.get(title) || 0) + 1);
    const part = (p.manufacturer + "|" + p.partNumber).trim().toLowerCase();
    mpns.set(part, (mpns.get(part) || 0) + 1);
  }
  return products.map((p) => {
    const photoCount = photosByProduct.get(p.id) ?? 0;
    const linked =
      fittedProducts.has(p.id) ||
      readApplications(p.specs).some((a) => knownModels.has(a.model_id));
    const issues = [
      ...productQualityIssues(p, photoCount, linked),
      ...(!countryOfOrigin(p.specs.country_of_origin)
        ? ["unknown_origin"]
        : []),
      ...((titles.get(p.name.ar.trim().toLowerCase()) || 0) > 1
        ? ["duplicate_title"]
        : []),
      ...((mpns.get(
        (p.manufacturer + "|" + p.partNumber).trim().toLowerCase(),
      ) || 0) > 1
        ? ["mpn_collision_review"]
        : []),
    ];
    const projected = publicProduct(p);
    const eligibleAr = eligibleProduct(p, "ar");
    const eligibleEn = eligibleProduct(p, "en");
    const priority = seoRemediationPriority({
      status: p.status,
      demo: p.demo,
      eligibleAr,
      issues,
    });
    return {
      id: p.id,
      sku: p.sku,
      name: p.name.en || p.name.ar,
      canonical: `${base}/ar/products/${publicProductSlug(p)}`,
      eligibleAr,
      eligibleEn,
      priority,
      status: p.status,
      demo: p.demo,
      photoCount,
      issues,
      score: Math.max(0, 100 - issues.length * 10),
      updatedAt: p.seo_updated_at || null,
      title: productSearchCopy(projected, "ar").title,
      description: productSearchCopy(projected, "ar").description,
    };
  });
}
export type SeoHealthRow = ReturnType<typeof seoHealthRows>[number];
export function csvReport(rows: Record<string, unknown>[]) {
  const keys = Object.keys(rows[0] || {});
  return (
    "\ufeff" +
    [
      keys,
      ...rows.map((r) =>
        keys.map((k) =>
          Array.isArray(r[k]) ? (r[k] as unknown[]).join(" | ") : (r[k] ?? ""),
        ),
      ),
    ]
      .map((r) =>
        r
          .map(
            (value) =>
              '"' +
              String(value)
                .replaceAll('"', '""')
                .replace(/^[=+@-]/, "'$&") +
              '"',
          )
          .join(","),
      )
      .join("\r\n")
  );
}
