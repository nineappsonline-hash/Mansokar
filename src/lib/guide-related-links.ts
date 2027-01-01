import type { Product } from "./catalog";
import { readApplications } from "./product-applications";

/**
 * Guides about a particular make must never surface unrelated product links.
 * Only recorded product->model applications qualify; product name isn't proof.
 */
export function guideMake(slug: string): string | undefined {
  if (slug.startsWith("peugeot-")) return "peugeot";
  if (slug === "opel-grandland-crossland-parts-prices") return "opel";
  if (slug === "chevrolet-captiva-part-number-check") return "chevrolet";
  if (slug === "opel-astra-h-parts-check" || slug === "opel-mokka-parts-check" || slug === "opel-astra-j-parts-check" || slug === "opel-insignia-a-parts-check") return "opel";
  if (slug === "chevrolet-malibu-parts-check" || slug === "chevrolet-cruze-parts-check") return "chevrolet";
  return undefined;
}

/** Explicitly scoped editorial guides should only link models discussed.
 * This is a filter over SAVED catalog fitments, not a claim of interchangeability.
 */
export function guideTargetModelSlugs(slug: string): ReadonlySet<string> | undefined {
  if (slug === "opel-grandland-crossland-parts-prices")
    return new Set(["grandland-x", "crossland-x"]);
  if (slug === "chevrolet-captiva-part-number-check")
    return new Set(["captiva"]);
  if (slug === "opel-astra-h-parts-check") return new Set(["astra-h"]);
  if (slug === "chevrolet-malibu-parts-check") return new Set(["malibu"]);
  if (slug === "opel-mokka-parts-check") return new Set(["mokka"]);
  if (slug === "opel-astra-j-parts-check") return new Set(["astra-j"]);
  if (slug === "opel-insignia-a-parts-check") return new Set(["insignia-a"]);
  if (slug === "chevrolet-cruze-parts-check") return new Set(["cruze"]);
  return undefined;
}

export function guideVerifiedProductIds(
  products: Product[],
  models: { id: string; brand: string; slug?: string }[],
  make: string,
  targetModelSlugs?: ReadonlySet<string>,
) {
  const modelIds = new Set(models.filter((m) => m.brand === make &&
    (!targetModelSlugs || (typeof m.slug === "string" && targetModelSlugs.has(m.slug)))).map((m) => m.id));
  return new Set(products.filter((p) =>
    readApplications(p.specs).some((a) => modelIds.has(a.model_id)),
  ).map((p) => p.id));
}

/** Links from product pages to editorial guides require real registered
 * product applications; a model mentioned in the title is not sufficient. */
export function relatedGuideSlugsForModels(
  models: { id: string; brand: string; slug?: string }[],
  recordedModelIds: string[],
  guides: { slug: string }[],
) {
  const byId = new Map(models.map((model) => [model.id, model]));
  const verified = recordedModelIds.map((id) => byId.get(id)).filter(
    (model): model is { id: string; brand: string; slug?: string } => Boolean(model),
  );
  return guides
    .filter((guide) => {
      const make = guideMake(guide.slug);
      if (!make) return false;
      const targets = guideTargetModelSlugs(guide.slug);
      return verified.some((model) =>
        model.brand === make && (!targets || (typeof model.slug === "string" && targets.has(model.slug))),
      );
    })
    .map((guide) => guide.slug);
}
