import "server-only";
import { allRows, vehicleCatalog } from "./db";
import { seoHealthRows, type SeoImageRecord } from "./seo-health";
import { siteOrigin } from "./site-url";
import type { Product } from "./catalog";
export async function seoHealthData() {
  const [products, images, fitments, cars] = await Promise.all([
    allRows<Product>("products"),
    allRows<SeoImageRecord>("product_images", "product_id,path,alt"),
    allRows<{ product_id: string; vehicle_config_id: string }>("product_fitments", "product_id,vehicle_config_id"),
    vehicleCatalog(),
  ]);
  return seoHealthRows(
    products,
    images,
    fitments,
    cars.models.map((m) => m.id),
    siteOrigin(),
    { models: cars.models, vehicles: cars.vehicles },
  );
}
