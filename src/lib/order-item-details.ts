import type { Locale } from "./catalog";
import {
  productCardVehicles,
  type CardCarCatalog,
} from "./product-card-vehicles";

export type OrderItemSnapshot = {
  name: Record<Locale, string>;
  price: number;
  sku?: string;
  vehicle?: { model_id?: string; year?: number } | null;
};

// Prefer the vehicle recorded at purchase over today's product compatibility.
export function orderItemVehicles(
  snapshot: OrderItemSnapshot,
  specs: Record<string, string>,
  catalog: CardCarCatalog,
  locale: Locale,
) {
  const saved = snapshot.vehicle;
  const model = catalog.models.find((model) => model.id === saved?.model_id);
  const brand = catalog.brands.find((brand) => brand.slug === model?.brand);
  if (saved && model && brand) {
    return [
      {
        id: model.id,
        name: `${locale === "ar" ? brand.ar : brand.name} ${model.name[locale]}`,
        years: Number.isInteger(saved.year) ? String(saved.year) : "",
      },
    ];
  }
  return productCardVehicles({ specs }, catalog, locale);
}
