import type { Product } from "./catalog";
import { readApplications } from "./product-applications";

/**
 * Guides about a particular make must never surface unrelated product links.
 * Only recorded product->model applications qualify; product name isn't proof.
 */
export function guideMake(slug: string): string | undefined {
  if (slug.startsWith("peugeot-")) return "peugeot";
  return undefined;
}

export function guideVerifiedProductIds(
  products: Product[],
  models: { id: string; brand: string }[],
  make: string,
) {
  const modelIds = new Set(models.filter((m) => m.brand === make).map((m) => m.id));
  return new Set(products.filter((p) =>
    readApplications(p.specs).some((a) => modelIds.has(a.model_id)),
  ).map((p) => p.id));
}

/** Links from product pages to editorial guides require real registered
 * product applications; a model mentioned in the title is not sufficient. */
export function relatedGuideSlugsForModels(
  models: { id: string; brand: string }[],
  recordedModelIds: string[],
  guides: { slug: string }[],
) {
  const byId = new Map(models.map((model) => [model.id, model.brand]));
  const verifiedMakes = new Set(recordedModelIds.map((id) => byId.get(id)).filter(Boolean));
  return guides
    .filter((guide) => {
      const make = guideMake(guide.slug);
      return make !== undefined && verifiedMakes.has(make);
    })
    .map((guide) => guide.slug);
}
