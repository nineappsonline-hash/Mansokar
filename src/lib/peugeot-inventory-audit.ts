import type { Product, Text } from "./catalog";
import { readApplications } from "./product-applications";
import { eligibleProduct } from "./seo-policy";

type Model = { id: string; brand: string; slug: string; name: Text };
type Vehicle = { id: string; brand: string; model: string };
type Fitment = { product_id: string; vehicle_config_id: string };

/** Diagnostic only. Never infer fitment from a product name or create URLs. */
export function peugeotInventoryAudit(input: {
  brands: { slug: string; models: string[] }[];
  models: Model[];
  vehicles: Vehicle[];
  products: Product[];
  fitments: Fitment[];
}) {
  const modelById = new Map(input.models.map((model) => [model.id, model]));
  const vehicleById = new Map(input.vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const modelKeysByProduct = new Map<string, Set<string>>();
  const addLink = (productId: string, model: Model | undefined) => {
    if (!model) return;
    const keys = modelKeysByProduct.get(productId) ?? new Set<string>();
    keys.add(`${model.brand}/${model.slug}`);
    modelKeysByProduct.set(productId, keys);
  };
  for (const product of input.products) {
    for (const app of readApplications(product.specs))
      addLink(product.id, modelById.get(app.model_id));
  }
  const modelByKey = new Map(input.models.map((model) => [`${model.brand}/${model.slug}`, model]));
  for (const fitment of input.fitments) {
    const vehicle = vehicleById.get(fitment.vehicle_config_id);
    if (!vehicle) continue;
    addLink(fitment.product_id, modelByKey.get(`${vehicle.brand}/${vehicle.model}`));
  }

  const eligible = input.products.filter((product) => eligibleProduct(product));
  const models = input.models.filter((model) => model.brand === "peugeot")
    .sort((a, b) => a.slug.localeCompare(b.slug, "en", { numeric: true }));
  const coverage = models.map((model) => {
    const key = `peugeot/${model.slug}`;
    const matches = eligible.filter((product) => modelKeysByProduct.get(product.id)?.has(key));
    const categoryCounts = new Map<string, number>();
    for (const product of matches)
      categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);
    // Model-category sitemap pages with the entire model inventory are
    // deliberately canonicalized to their model landing page.
    return {
      modelId: model.id,
      slug: model.slug,
      name: model.name,
      eligibleProducts: matches.length,
      categories: [...categoryCounts].map(([slug, count]) => ({
        slug, count, distinctIndexable: count > 0 && count < matches.length,
      })).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug)),
      expectedModelSitemap: matches.length > 0,
      issue: matches.length ? null : "no_eligible_confirmed_fitment",
    };
  });
  const linkedPeugeot = eligible.filter((product) =>
    [...(modelKeysByProduct.get(product.id) ?? [])].some((key) => key.startsWith("peugeot/")));
  // Names are only evidence for a manual data review, never fitment proof.
  const allUnlinkedCandidates = input.products.filter((product) => {
    if (modelKeysByProduct.get(product.id)?.size && [...modelKeysByProduct.get(product.id)!]
      .some((key) => key.startsWith("peugeot/"))) return false;
    const text = [product.name?.ar, product.name?.en, product.description?.ar,
      product.description?.en, ...(product.synonyms?.ar ?? []), ...(product.synonyms?.en ?? [])].join(" ");
    return /(?:بيجو|peugeot)/i.test(text);
  }).map((product) => ({
    id: product.id, sku: product.sku, name: product.name,
    status: product.status, seoEligible: eligibleProduct(product),
    issue: "brand_mentioned_without_confirmed_peugeot_application",
  }));
  const unlinkedCandidates = allUnlinkedCandidates.slice(0, 200);
  return {
    brandRegistered: input.brands.some((brand) => brand.slug === "peugeot"),
    modelCount: models.length,
    eligibleProductsWithConfirmedPeugeotModel: linkedPeugeot.length,
    modelPagesReady: coverage.filter((model) => model.expectedModelSitemap).length,
    modelCategoryPagesReady: coverage.flatMap((model) =>
      model.categories.filter((cat) => cat.distinctIndexable)).length,
    unlinkedCandidateTotal: allUnlinkedCandidates.length,
    unlinkedEligibleCount: allUnlinkedCandidates.filter((p) => p.seoEligible).length,
    unlinkedCandidateCountSampled: unlinkedCandidates.length,
    candidateSampleLimit: 200,
    models: coverage,
    unlinkedCandidates,
    // Only for authenticated, on-demand CSV review; not part of default JSON.
    // Export records are not used to assert fitment or build SEO URLs.
    reviewCandidates: allUnlinkedCandidates,
    notice: "Product text is NOT proof of fitment. Do not create or modify product applications without supplier/OEM verification.",
  };
}

/** Spreadsheet-safe CSV for the authenticated admin only. Data fields may come
 * from supplier imports: prefix formula-leading cells to prevent CSV injection. */
function csvCell(value: unknown) {
  const normalized = String(value ?? "").replace(/\r?\n/g, " ").trim();
  const safe = /^[=+@\-\t\r]/.test(normalized) ? "'" + normalized : normalized;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function peugeotReviewCsv(
  audit: ReturnType<typeof peugeotInventoryAudit>
) {
  const header = ["product_id", "sku", "name_ar", "name_en", "published_status", "seo_eligible", "review_reason", "review_url"];
  const rows = audit.reviewCandidates.map((candidate) => [
    candidate.id,
    candidate.sku,
    candidate.name.ar,
    candidate.name.en,
    candidate.status,
    candidate.seoEligible ? "yes" : "no",
    candidate.issue,
    "/admin?module=products&id=" + encodeURIComponent(candidate.id) + "&tab=vehicles",
  ]);
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
