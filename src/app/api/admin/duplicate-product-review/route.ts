import { allRows, configured, publicProductFields, requireAdmin } from "@/lib/db";
import type { Product } from "@/lib/catalog";
import { duplicateProductReview, type DuplicateReviewImage, type DuplicateReviewFitment, type DuplicateOrderReference, type DuplicateSavedCart } from "@/lib/duplicate-product-audit";
import { csvReport } from "@/lib/seo-health";

export const dynamic = "force-dynamic";

/** Admin-only diagnostic. Never mutates products, orders, slugs or redirects. */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  try { await requireAdmin(); }
  catch { return Response.json({ error: "Administrator access required" }, { status: 401, headers }); }
  if (!configured()) return Response.json({ error: "Database not configured" }, { status: 503, headers });
  const format = new URL(request.url).searchParams.get("format") || "json";
  if (!["json", "csv"].includes(format)) return Response.json({ error: "Invalid report format" }, { status: 400, headers });
  try {
    const [products, images, fitments, orderItems, savedCarts] = await Promise.all([
      allRows<Product & {created_at?: string}>("products", publicProductFields + ",created_at"),
      allRows<DuplicateReviewImage>("product_images", "product_id,path"),
      allRows<DuplicateReviewFitment>("product_fitments", "product_id,vehicle_config_id"),
      allRows<DuplicateOrderReference>("order_items", "product_id"),
      allRows<DuplicateSavedCart>("member_carts", "items"),
    ]);
    const report = duplicateProductReview(products, images, fitments, orderItems, savedCarts);
    if (format === "csv") {
      const rows = report.groups.flatMap((group) => group.products.map((p) => ({
        manufacturer: group.manufacturer,
        partNumber: group.partNumber,
        reviewStatus: group.reviewStatus,
        suggestedPrimarySku: group.suggestedPrimarySku,
        suggestedPrimaryId: group.suggestedPrimaryId,
        suggestedPrimaryReason: group.suggestedPrimaryReason,
        requiresMerchantConfirmation: group.requiresMerchantConfirmation,
        seoRedirectActive: group.seoRedirectActive,
        seoAliasRecordCount: group.seoAliasRecordCount,
        differingCatalogFields: group.differences.join(" | "),
        groupSize: group.productCount,
        sku: p.sku,
        productId: p.id,
        name: p.name,
        priceInPiasters: p.price,
        saleInPiasters: p.sale ?? "",
        photoCount: p.photoCount,
        fitmentCount: p.fitmentCount,
        applicationCount: p.applicationCount,
        historicOrderLineCount: p.historicalOrderLineCount,
        savedCartCount: p.savedCartCount,
        hasExistingReferences: group.hasExistingReferences,
      })));
      return new Response(csvReport(rows), {
        headers: { ...headers, "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="mopc-duplicate-product-review.csv"' },
      });
    }
    return Response.json(report, { headers });
  } catch {
    return Response.json({ error: "Duplicate product review unavailable" }, { status: 503, headers });
  }
}
