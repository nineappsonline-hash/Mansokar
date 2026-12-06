import { requireAdmin, allRows, catalog, configured, vehicleCatalog } from "@/lib/db";
import { peugeotInventoryAudit, peugeotReviewCsv } from "@/lib/peugeot-inventory-audit";
import type { Product } from "@/lib/catalog";

export const dynamic = "force-dynamic";
/** Admin-only, read-only catalog and compatibility diagnostic. */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  try { await requireAdmin(); }
  catch { return Response.json({ error: "Admin authentication required" }, { status: 401, headers }); }
  if (!configured()) return Response.json({ error: "Database not configured" }, { status: 503, headers });
  try {
    const [{ brands, models, vehicles }, products, fitments] = await Promise.all([
      vehicleCatalog(),
      catalog({ all: true }),
      allRows<{ product_id: string; vehicle_config_id: string }>("product_fitments", "product_id,vehicle_config_id"),
    ]);
    const audit = peugeotInventoryAudit({
      brands, models, vehicles, products: products as Product[], fitments,
    });
    if (new URL(request.url).searchParams.get("format") === "csv") {
      return new Response(peugeotReviewCsv(audit), {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="mopc-peugeot-fitment-review.csv"',
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    const { reviewCandidates: _notForJson, ...summary } = audit;
    return Response.json(summary, { headers });
  } catch {
    return Response.json({ error: "Vehicle SEO inventory audit unavailable" }, { status: 503, headers });
  }
}
