import type { Locale, Text } from "./catalog";
import { modelCategoryBrowsePaths } from "./model-category-navigation";

export type BrandModelCategoryLink = {
  modelSlug: string;
  modelName: Text;
  total: number;
  categories: { href: string; name: Text; count: number }[];
};

/**
 * Make -> model -> category links only where published Supabase inventory
 * confirms the category exists and the landing isn't a duplicate of its
 * parent model. Do not infer part fitment from a model title.
 */
export function brandModelCategoryLinks(input: {
  locale: Locale;
  make: string;
  makeName: { ar: string; en: string };
  models: { slug: string; name: Text }[];
  categories: { slug: string; name: Text }[];
  inventory: ReadonlyMap<string, { modelTotal: number; categoryTotals: Record<string, number> }>;
  maxCategories?: number;
}): BrandModelCategoryLink[] {
  const { make, makeName, locale } = input;
  const maxCategories = Math.max(0, Math.min(input.maxCategories ?? 5, 8));
  return input.models.flatMap((model) => {
    const data = input.inventory.get(model.slug);
    if (!data || data.modelTotal <= 0) return [];
    const categories = input.categories.map((category) => ({
      ...category,
      total: data.categoryTotals[category.slug] ?? 0,
    }));
    const paths = modelCategoryBrowsePaths({
      locale, make, model: model.slug,
      makeName, modelName: model.name, modelTotal: data.modelTotal,
      categories,
    });
    const eligible = categories.filter((category) =>
      paths.has(`/brands/${make}/${model.slug}/${category.slug}`));
    eligible.sort((a, b) => b.total - a.total ||
      a.slug.localeCompare(b.slug));
    return [{
      modelSlug: model.slug,
      modelName: model.name,
      total: data.modelTotal,
      categories: eligible.slice(0, maxCategories).map((category) => ({
        href: `/${locale}/brands/${make}/${model.slug}/${category.slug}`,
        name: category.name,
        count: category.total,
      })),
    }];
  });
}
