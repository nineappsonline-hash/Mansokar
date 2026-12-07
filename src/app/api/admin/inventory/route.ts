import { requireAdmin, service } from "@/lib/db";
import { enforceRate } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  let admin: { id: string };
  try {
    admin = await requireAdmin();
  } catch {
    return Response.json({ error: "تسجيل دخول المدير مطلوب" }, { status: 401, headers });
  }
  try {
    await enforceRate(request, "admin-inventory", 30);
    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      return Response.json({ error: "بيانات غير صالحة" }, { status: 400, headers });
    const body = payload as Record<string, unknown>;
    const productId = typeof body.productId === "string" ? body.productId.trim() : "";
    const qty = body.quantity;
    const threshold = body.threshold;
    if (!productId || productId.length > 160 ||
      !(qty === null || (Number.isSafeInteger(qty) && Number(qty) >= 0 && Number(qty) <= 10000000)) ||
      !Number.isSafeInteger(threshold) || Number(threshold) < 0 || Number(threshold) > 1000000)
      return Response.json({ error: "راجع الكمية وحد التنبيه، والأرقام لازم تكون صحيحة وموجبة" }, { status: 400, headers });
    const db = service();
    const { data: product, error: productError } = await db.from("products")
      .select("id").eq("id", productId).maybeSingle();
    if (productError) throw productError;
    if (!product)
      return Response.json({ error: "المنتج غير موجود" }, { status: 404, headers });
    const { data: previous, error: previousError } = await db.from("product_inventory")
      .select("quantity,low_stock_threshold").eq("product_id", productId).maybeSingle();
    if (previousError) throw previousError;
    const row = { product_id: productId, quantity: qty, low_stock_threshold: threshold, updated_at: new Date().toISOString(), updated_by: admin.id };
    const { error: writeError } = await db.from("product_inventory").upsert(row, { onConflict: "product_id" });
    if (writeError) throw writeError;
    const { error: auditError } = await db.from("admin_audit_logs").insert({
      user_id: admin.id, action: "admin-inventory-update",
      details: { product_id: productId, before: previous ?? null, after: { quantity: qty, low_stock_threshold: threshold } },
    });
    if (auditError) {
      console.error("Admin inventory audit write failed", auditError.message);
      return Response.json({ error: "تم تحديث المخزون لكن تعذّر تسجيل العملية في السجل؛ راجع سجل النظام" }, { status: 500, headers });
    }
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    console.error("Admin inventory update failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "تعذّر تحديث المخزون، حاول مرة أخرى" }, { status: 500, headers });
  }
}
