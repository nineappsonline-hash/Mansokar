import type { Product } from "./catalog";
export const SEO_PRIORITY_MAKES = ["chevrolet", "opel", "peugeot", "mg"] as const;
import { readApplications } from "./product-applications";
import { publicProduct, publicProductSlug } from "./public-product";
import { productSearchCopy } from "./product-seo";
import { eligibleProduct, productQualityIssues, productIndexingBlockers } from "./seo-policy";
import { countryOfOrigin } from "./product-specifications";
/** Data-quality fix order, not a search-ranking or traffic estimate. */
export function seoRemediationPriority(input: {
  status: string;
  demo: boolean;
  eligibleAr: boolean;
  issues: string[];
}) {
  if (input.demo || input.status !== "published") return "P3" as const;
  const blocking = new Set(["missing_arabic_name", "missing_manufacturer", "missing_mpn", "invalid_price", "missing_photos", "unknown_compatibility"]);
  if (!input.eligibleAr || input.issues.some((issue) => blocking.has(issue))) return "P1" as const;
  const improve = new Set(["missing_english_translation", "missing_arabic_description", "missing_english_description", "duplicate_title", "mpn_collision_review", "unknown_stock", "invalid_image_reference", "missing_image_alt_ar", "missing_image_alt_en", "generic_product_name"]);
  if (input.issues.some((issue) => improve.has(issue))) return "P2" as const;
  return "P3" as const;
}
/** Generic titles provide no item identity; flag for merchant review without
 * guessing the missing part name or rewriting canonical product URLs. */
export function genericCatalogName(name: string) {
  const normalized = name.normalize("NFKC").trim().toLocaleLowerCase()
    .replace(/[\s._–—-]+/g, " ");
  return new Set([
    "genuine parts", "genuine part", "spare parts", "spare part",
    "قطع غيار", "قطع غيار اصلية", "قطع غيار أصلية",
  ]).has(normalized);
}

export type SeoImageRecord = {
  product_id: string;
  path?: string | null;
  alt?: { ar?: string | null; en?: string | null } | null;
};

/** Validates stored references, not whether a remote image returns HTTP 200. */
export function usableImageReference(path: string | null | undefined) {
  if (typeof path !== "string" || !path.trim()) return false;
  const value = path.trim();
  if (/^https?:/i.test(value)) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && Boolean(url.hostname);
    } catch {
      return false;
    }
  }
  // Relative paths are storage keys; reject protocols and traversal.
  return !/^[a-z][a-z0-9+.-]*:/i.test(value) &&
    !value.startsWith("/") && !value.includes("..") &&
    !/[\\\\\s]/.test(value);
}

export function seoHealthRows(
  products: Product[],
  images: SeoImageRecord[],
  fitments: { product_id: string; vehicle_config_id?: string }[],
  modelIds: string[],
  base: string,
  cars?: { models: { id: string; brand: string }[]; vehicles: { id: string; brand: string }[] },
) {
  const photoCounts = new Map<string, number>();
  const imageIssues = new Map<string, Set<string>>();
  const linkedFitments = new Map<string, Set<string>>();
  const modelBrands = new Map((cars?.models ?? []).map((m) => [m.id, m.brand]));
  const vehicleBrands = new Map((cars?.vehicles ?? []).map((v) => [v.id, v.brand]));
  const knownModels = new Set(modelIds);
  for (const photo of images) {
    // Legacy tests provide product_id alone, so only validate path/alt when
    // those fields have actually been selected from product_images.
    const hasPath = Object.prototype.hasOwnProperty.call(photo, "path");
    const hasAlt = Object.prototype.hasOwnProperty.call(photo, "alt");
    const issues = imageIssues.get(photo.product_id) ?? new Set<string>();
    if (hasPath && !usableImageReference(photo.path)) {
      issues.add("invalid_image_reference");
    } else {
      photoCounts.set(photo.product_id, (photoCounts.get(photo.product_id) ?? 0) + 1);
    }
    if (hasAlt) {
      if (typeof photo.alt?.ar !== "string" || !photo.alt.ar.trim()) issues.add("missing_image_alt_ar");
      if (typeof photo.alt?.en !== "string" || !photo.alt.en.trim()) issues.add("missing_image_alt_en");
    }
    imageIssues.set(photo.product_id, issues);
  }
  for (const fitment of fitments) {
    const makes = linkedFitments.get(fitment.product_id) ?? new Set<string>();
    const make = fitment.vehicle_config_id ? vehicleBrands.get(fitment.vehicle_config_id) : undefined;
    if (make) makes.add(make);
    linkedFitments.set(fitment.product_id, makes);
  }
  // A generic product name may be legitimately shared by many different
  // manufacturer references. Flag actual indexable search-title collisions,
  // including manually authored titles, instead of matching short item names.
  const titleCounts = new Map<string, number>();
  const titleKey = (p: Product, locale: "ar" | "en") =>
    locale + "|" + productSearchCopy(publicProduct(p), locale).title
      .replace(/\s+/g, " ").trim().toLocaleLowerCase();
  const mpns = new Map<string, number>();
  for (const p of products) {
    if (eligibleProduct(p, "ar")) {
      const key = titleKey(p, "ar");
      titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
    }
    if (eligibleProduct(p, "en")) {
      const key = titleKey(p, "en");
      titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
    }
    // Only simultaneously indexable listings can compete for the same MPN.
    // Historical drafts and demonstration products are not live SEO collisions.
    if (eligibleProduct(p)) {
      const part = (p.manufacturer + "|" + p.partNumber).trim().toLowerCase();
      mpns.set(part, (mpns.get(part) || 0) + 1);
    }
  }
  return products.map((p) => {
    const photoCount = photoCounts.get(p.id) ?? 0;
    const applications = readApplications(p.specs);
    // Orphan fitment records do not prove compatibility: require a known vehicle.
    const linked = Boolean(linkedFitments.get(p.id)?.size) ||
      applications.some((a) => knownModels.has(a.model_id));
    const makes = new Set(linkedFitments.get(p.id) ?? []);
    for (const app of applications) { const make = modelBrands.get(app.model_id); if (make) makes.add(make); }
    const priorityMakes = SEO_PRIORITY_MAKES.filter((make) => makes.has(make));
    const issues = [
      ...productQualityIssues(p, photoCount, linked),
      ...(imageIssues.get(p.id) ?? []),
      ...([p.name.ar, p.name.en].some((name) => genericCatalogName(name)) ? ["generic_product_name"] : []),
      ...(!p.description?.ar?.trim() ? ["missing_arabic_description"] : []),
      ...(!p.description?.en?.trim() ? ["missing_english_description"] : []),
      ...(!countryOfOrigin(p.specs.country_of_origin)
        ? ["unknown_origin"]
        : []),
      ...((eligibleProduct(p, "ar") &&
        (titleCounts.get(titleKey(p, "ar")) ?? 0) > 1) ||
        (eligibleProduct(p, "en") &&
        (titleCounts.get(titleKey(p, "en")) ?? 0) > 1)
        ? ["duplicate_title"]
        : []),
      ...(eligibleProduct(p) && (mpns.get(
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
      manufacturer: p.manufacturer,
      partNumber: p.partNumber,
      name: p.name.en || p.name.ar,
      canonical: `${base}/ar/products/${publicProductSlug(p)}`,
      eligibleAr,
      eligibleEn,
      indexingBlockersAr: productIndexingBlockers(p, "ar"),
      indexingBlockersEn: productIndexingBlockers(p, "en"),
      priority,
      status: p.status,
      demo: p.demo,
      photoCount,
      priorityMakes,
      issues,
      score: Math.max(0, 100 - issues.length * 10),
      updatedAt: p.seo_updated_at || null,
      title: productSearchCopy(projected, "ar").title,
      description: productSearchCopy(projected, "ar").description,
    };
  });
}
export type SeoHealthRow = ReturnType<typeof seoHealthRows>[number];
/** Share exactly the same filter rules between admin UI and CSV export.
 * Brand is based only on verified catalog fitment, never the product title.
 */
export type SeoRemediationFilters = {
  make: string;
  priority: string;
  issue: string;
  query: string;
  indexability: string;
};
export function filterSeoRemediationRows(rows: SeoHealthRow[], filters: SeoRemediationFilters) {
  const query = filters.query.trim().toLocaleLowerCase();
  return rows.filter((row) =>
    (!query || [row.name, row.sku, row.partNumber, row.manufacturer]
      .some((value) => value.toLocaleLowerCase().includes(query))) &&
    (!filters.issue || row.issues.includes(filters.issue)) &&
    (!filters.priority || filters.priority === "all" || row.priority === filters.priority) &&
    (filters.indexability === "all" ||
      (filters.indexability === "blocked_ar" && row.indexingBlockersAr.length > 0) ||
      (filters.indexability === "blocked_en" && row.indexingBlockersEn.length > 0) ||
      (filters.indexability === "eligible_ar" && row.eligibleAr)) &&
    (filters.make === "all" ||
      (filters.make === "priority" && row.priorityMakes.length > 0) ||
      (filters.make === "unassigned" && row.priorityMakes.length === 0) ||
      row.priorityMakes.includes(filters.make as typeof SEO_PRIORITY_MAKES[number])),
  );
}

/** An actionable export queue: the four focus makes first, then P1 data
 * blockers, then P2 content gaps. This is not a Google ranking prediction. */
export function sortedSeoRemediationRows(rows: SeoHealthRow[]) {
  const rank = { P1: 0, P2: 1, P3: 2 };
  return [...rows].sort((a, b) =>
    Number(b.priorityMakes.length > 0) - Number(a.priorityMakes.length > 0) ||
    rank[a.priority] - rank[b.priority] ||
    b.issues.length - a.issues.length ||
    a.sku.localeCompare(b.sku),
  );
}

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
