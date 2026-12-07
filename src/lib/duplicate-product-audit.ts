import type { Product } from "./catalog";
import { readApplications } from "./product-applications";

/** Admin-only review logic. No deletion, canonical change, or redirect is made. */
export type DuplicateReviewImage = { product_id: string; path?: string | null };
export type DuplicateReviewFitment = { product_id: string; vehicle_config_id: string };
export type DuplicateOrderReference = { product_id: string };
export type DuplicateSavedCart = { items: unknown };

const stable = (value: unknown): string => {
  if (Array.isArray(value)) return JSON.stringify(value.map(stable));
  if (value && typeof value === "object") {
    return JSON.stringify(Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]));
  }
  return JSON.stringify(value ?? null);
};

export function duplicateProductReview(
  products: (Product & { created_at?: string })[], images: DuplicateReviewImage[], fitments: DuplicateReviewFitment[],
  orderItems: DuplicateOrderReference[] = [], savedCarts: DuplicateSavedCart[] = [],
) {
  // Historical orders reference original product IDs, even when metadata matches.
  const orderCounts = new Map<string, number>();
  for (const item of orderItems) {
    if (typeof item.product_id !== "string") continue;
    orderCounts.set(item.product_id, (orderCounts.get(item.product_id) ?? 0) + 1);
  }
  const cartCounts = new Map<string, number>();
  for (const cart of savedCarts) {
    if (!Array.isArray(cart.items)) continue;
    const ids = new Set<string>();
    for (const item of cart.items) {
      if (item && typeof item === "object" && typeof item.id === "string") ids.add(item.id);
    }
    for (const id of ids) cartCounts.set(id, (cartCounts.get(id) ?? 0) + 1);
  }
  const photoMap = new Map<string, string[]>();
  const fitmentMap = new Map<string, string[]>();
  for (const image of images) {
    const records = photoMap.get(image.product_id) ?? [];
    if (image.path) records.push(image.path);
    photoMap.set(image.product_id, records);
  }
  for (const fitment of fitments) {
    const records = fitmentMap.get(fitment.product_id) ?? [];
    records.push(fitment.vehicle_config_id);
    fitmentMap.set(fitment.product_id, records);
  }
  const normalized = (value: string) => value.trim().toLocaleLowerCase();
  const groups = new Map<string, (Product & { created_at?: string })[]>();
  for (const p of products) {
    if (p.demo || p.status !== "published" || !p.manufacturer?.trim() || !p.partNumber?.trim()) continue;
    const key = normalized(p.manufacturer) + "|" + normalized(p.partNumber);
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const groupsToReview = [...groups.entries()].filter(([, items]) => items.length > 1);
  const entries = groupsToReview.map(([key, items]) => {
    // Preserve historic order references first, then prefer the oldest
    // published record. This is a suggested primary, NEVER an auto-merge.
    const [base, ...rest] = [...items].sort((a,b) =>
      (orderCounts.get(b.id) ?? 0) - (orderCounts.get(a.id) ?? 0) ||
      (Date.parse(a.created_at ?? "") || 0) - (Date.parse(b.created_at ?? "") || 0) ||
      a.id.localeCompare(b.id));
    const differences = new Set<string>();
    const photos = (p: Product) => [...new Set(photoMap.get(p.id) ?? [])].sort();
    const modelApplications = (p: Product) => readApplications(p.specs ?? {})
      .map((a) => [a.model_id, [...a.years].sort((a,b) => a-b)]).sort((a,b) => String(a[0]).localeCompare(String(b[0])));
    const fitted = (p: Product) => [...new Set(fitmentMap.get(p.id) ?? [])].sort();
    const compare = (field: string, get: (p: Product) => unknown) => {
      if (rest.some((p) => stable(get(p)) !== stable(get(base)))) differences.add(field);
    };
    compare("price", (p) => p.price);
    compare("sale", (p) => p.sale);
    compare("category", (p) => p.category);
    // Importer-generated families often equal each product's SKU; they
    // describe the record identity, not a true commercial part difference.
    compare("family", (p) => p.family === p.sku ? "__imported_sku_family__" : p.family);
    compare("part_type", (p) => p.type);
    compare("condition", (p) => p.condition);
    compare("orderable", (p) => p.orderable);
    compare("arabic_name", (p) => p.name?.ar);
    compare("english_name", (p) => p.name?.en);
    compare("product_description", (p) => p.description);
    // The legacy public slug is different for each distinct ID by design.
    // Keep it for redirects; don't report it as a physical item difference.
    compare("recorded_specs", (p) => Object.fromEntries(
      Object.entries(p.specs ?? {}).filter(([k]) =>
        k !== "public_slug" && k !== "seo_duplicate_of")));
    compare("product_images", photos);
    compare("vehicle_fitments", fitted);
    compare("model_applications", modelApplications);
    const seoAliasRecordCount = rest.filter((p) => p.specs?.seo_duplicate_of === base.id).length;
    const seoRedirectActive = rest.length > 0 && seoAliasRecordCount === rest.length;
    const historicalOrderLineCount = items.reduce((sum, p) => sum + (orderCounts.get(p.id) ?? 0), 0);
    const savedCartLineCount = items.reduce((sum, p) => sum + (cartCounts.get(p.id) ?? 0), 0);
    return {
      manufacturer: base.manufacturer, partNumber: base.partNumber, groupKey: key,
      suggestedPrimaryId: base.id,
      suggestedPrimarySku: base.sku,
      suggestedPrimaryReason: (orderCounts.get(base.id) ?? 0) > 0
        ? "historical_order_reference"
        : "oldest_published_catalog_record",
      requiresMerchantConfirmation: true,
      historicalOrderLineCount, savedCartLineCount,
      seoAliasRecordCount, seoRedirectActive,
      hasExistingReferences: historicalOrderLineCount > 0 || savedCartLineCount > 0,
      productCount: items.length,
      differences: [...differences].sort(),
      reviewStatus: differences.size ? "catalog_data_differs_manual_review" : "catalog_data_matches_check_orders_and_links",
      products: [base, ...rest].map((p) => ({
        id: p.id, sku: p.sku, name: p.name.ar, price: p.price, sale: p.sale,
        status: p.status, orderable: p.orderable,
        photoCount: photos(p).length, fitmentCount: fitted(p).length,
        applicationCount: modelApplications(p).length,
        historicalOrderLineCount: orderCounts.get(p.id) ?? 0,
        savedCartCount: cartCounts.get(p.id) ?? 0,
      })),
    };
  }).sort((a,b) => b.differences.length - a.differences.length ||
    a.manufacturer.localeCompare(b.manufacturer) || a.partNumber.localeCompare(b.partNumber));
  return {
    checkedAt: new Date().toISOString(),
    duplicateGroups: entries.length,
    productRecords: entries.reduce((sum, entry) => sum + entry.productCount, 0),
    groupsWithCatalogDifferences: entries.filter((entry) => entry.differences.length > 0).length,
    groupsWithNoDetectedCatalogDifferences: entries.filter((entry) => entry.differences.length === 0).length,
    groupsWithHistoricalOrderReferences: entries.filter((entry) => entry.historicalOrderLineCount > 0).length,
    groupsWithSavedCartReferences: entries.filter((entry) => entry.savedCartLineCount > 0).length,
    groupsWithSeoRedirects: entries.filter((entry) => entry.seoRedirectActive).length,
    note: "Read-only primary suggestions; no changes to product status or URLs. SKU-based family and legacy public_slug are record identifiers, not proof of a different physical part. Matching business data does not prove safe merger; preserve orders, carts and inbound links.",
    groups: entries,
  };
}
