import { automaticProduct } from "./product-automation";
import { applicationSpecs } from "./product-applications";
import { z } from "zod";
export type ImportCategory = {
  slug: string;
  name: { ar: string; en: string };
};

export function resolveImportedCategory(
  raw: string | undefined,
  categories: ImportCategory[],
): string | undefined {
  const name = (raw || "").normalize("NFKC")
    .trim()
    .replace(/[\u0640-\u065F]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
  if (!name) return undefined;
  return categories.find((category) =>
    [category.slug, category.name.ar, category.name.en].some((value) =>
      value.normalize("NFKC").trim()
        .replace(/[\u0640-\u065F]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/\s+/g, " ")
        .toLocaleLowerCase() === name,
    )
  )?.slug;
}

export function prepareItemRows(
  rows: any[],
  models: {
    id: string;
    brand: string;
    slug: string;
    name: { ar: string; en: string };
  }[],
  existing: any[],
  categories: ImportCategory[] = [],
) {
  return rows.map((row, index) => {
    if (!row.spreadsheet) return row;
    const old =
      existing.find((p) => p.sku === row.sku) ||
      (row.sku_automatic
        ? existing.find((p) => p.sku === row.item_key)
        : undefined);
    const grouped = new Map<string, number[]>();
    const inputs = z
      .array(
        z.object({
          make: z.string().min(1).max(100),
          model: z.string().min(1).max(100),
          years: z.array(z.number().int().min(1950).max(2100)).max(151),
        }),
      )
      .max(1000)
      .parse(row.applications_input || []);
    for (const input of inputs) {
      const model = models.find(
        (m) =>
          m.brand === String(input.make).toLowerCase() &&
          m.slug === String(input.model).toLowerCase(),
      );
      if (!model)
        throw Error(
          `Row ${index + 1}: unknown car make/model ${input.make}/${input.model}. Use Car models sheet codes.`,
        );
      grouped.set(model.id, [
        ...new Set([...(grouped.get(model.id) || []), ...input.years]),
      ] as number[]);
    }
    const applications = [...grouped].map(([model_id, years]) => ({
      model_id,
      years,
    }));
    const rawCategory = String(row.category || "").trim();
    // Legacy standalone callers have no categories catalog. Production imports
    // always supply the saved catalog and therefore validate every category.
    const resolvedCategory = categories.length
      ? resolveImportedCategory(rawCategory, categories)
      : (rawCategory || undefined);
    if (categories.length && rawCategory && !resolvedCategory)
      throw Error(`Row ${index + 2}: unknown category "${rawCategory}". Use a category name from the Categories sheet, in Arabic or English, or its code.`);
    if (categories.length && !rawCategory && !old?.category)
      throw Error(`Row ${index + 2}: missing category. Fill "القسم" or "category" with a saved category name. No products were imported.`);
    const sku = old?.sku || row.sku;
    const auto = automaticProduct({
      name: row.name,
      manufacturer: row.manufacturer,
      partNumber: row.partNumber,
      sku,
      slug: old?.slug || undefined,
      months: row.specs.warranty_months
        ? Number(row.specs.warranty_months)
        : null,
      vehicles: applications.flatMap((a) => {
        const m = models.find((m) => m.id === a.model_id)!;
        if (!a.years.length) return [{name: {ar: `${m.brand} ${m.name.ar}`, en: `${m.brand} ${m.name.en}`}}];
        return [...a.years]
          .sort((a, b) => a - b)
          .map((year) => ({
            name: {
              ar: `${m.brand} ${m.name.ar} ${year}`,
              en: `${m.brand} ${m.name.en} ${year}`,
            },
          }));
      }),
    });
    return {
      ...old,
      ...row,
      ...auto,
      warranty: row.specs.warranty_months
        ? auto.warranty
        : (row.warranty ?? old?.warranty ?? null),
      category: resolvedCategory || old?.category || (categories.length ? undefined : "spare-parts"),
      family: old?.family || row.family,
      specs: applicationSpecs({ ...old?.specs, ...row.specs }, applications),
    };
  });
}
