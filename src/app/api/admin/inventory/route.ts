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
    const expectedQty = body.expectedQuantity;
    const expectedThreshold = body.expectedThreshold;
    if (!(expectedQty === null || (Number.isSafeInteger(expectedQty) &&
      Number(expectedQty) >= 0 && Number(expectedQty) <= 10000000)) ||
      !Number.isSafeInteger(expectedThreshold) || Number(expectedThreshold) < 0 ||
      Number(expectedThreshold) > 1000000)
      return Response.json({ error: "بيانات الجرد القديمة غير صالحة؛ حدّث الصفحة" }, { status: 400, headers });
    // Atomic read/compare/write/audit under a product row lock: a newly confirmed
    // order cannot be overwritten by an admin using an old browser tab.
    const { error: writeError } = await service().rpc("admin_set_counted_inventory", {
      p_actor: admin.id,
      p_product: productId,
      p_quantity: qty,
      p_threshold: threshold,
      p_expected_quantity: expectedQty,
      p_expected_threshold: expectedThreshold,
    });
    if (writeError) {
      if (writeError.message.includes("Inventory changed since page load"))
        return Response.json({ error: "المخزون اتغير من وقت فتح الصفحة. اعمل تحديث للصفحة قبل الحفظ" }, { status: 409, headers });
      if (writeError.message.includes("Unknown product"))
        return Response.json({ error: "المنتج غير موجود" }, { status: 404, headers });
      if (writeError.message.includes("Cannot clear counted quantity"))
        return Response.json({ error: "مينفعش تمسح الكمية وفيه طلبات محجوز لها مخزون. غيّر الكمية لرقم صحيح بعد الجرد" }, { status: 409, headers });
      throw writeError;
    }
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    console.error("Admin inventory update failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "تعذّر تحديث المخزون، حاول مرة أخرى" }, { status: 500, headers });
  }
}
