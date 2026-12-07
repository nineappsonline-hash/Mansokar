import Link from "next/link";
import { service } from "@/lib/db";
import { money } from "@/lib/catalog";
import { AdminInventoryEditor } from "./admin-inventory-editor";

// These are live, read-only operational views. All changes continue through
// the existing authenticated, audited order/product actions.
type View = "payments" | "inventory" | "audit";
const dateLabel = (value: string) =>
  new Date(value).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
const paymentLabels: Record<string, string> = {
  card: "بطاقة / تقسيط", installments: "تقسيط", instapay: "InstaPay",
  wallet: "محفظة إلكترونية", cod: "دفع عند الاستلام (قديم)",
};
const statusLabels: Record<string, string> = {
  pending: "بانتظار المراجعة", verified: "مقبول", rejected: "مرفوض",
  paid: "مدفوع", unpaid: "غير مدفوع", failed: "فشل الدفع",
  refunded: "مسترد", partially_refunded: "مسترد جزئيًا",
};
const cut = (value: unknown, max = 90) =>
  typeof value === "string" ? value.slice(0, max) : "—";
function Toolbar({ view, value, placeholder }: { view: View; value: string; placeholder: string }) {
  return <form className="mopc-ops-toolbar" action="/admin" method="get">
    <input type="hidden" name="module" value={view} />
    <input type="search" name="q" defaultValue={value} maxLength={80}
      placeholder={placeholder} aria-label="البحث" />
    <button className="button" type="submit">بحث</button>
    {value && <Link className="button secondary" href={`/admin?module=${view}`}>مسح البحث</Link>}
  </form>;
}
function Head({ title, detail }: { title: string; detail: string }) {
  return <div className="mopc-ops-head"><h2>{title}</h2><p>{detail}</p></div>;
}
function Empty({ text }: { text: string }) { return <p className="notice">{text}</p>; }
export async function AdminOperations({ view, search = "" }: { view: View; search?: string }) {
  const db = service();
  const needle = search.trim().toLocaleLowerCase("ar").slice(0, 80);
  if (view === "payments") {
    const [{ data: transfers, error: transferError },
      { data: payments, error: paymentsError }] = await Promise.all([
      db.from("manual_transfers")
        .select("id,order_id,method,amount,status,proof_path,created_at")
        .order("created_at", { ascending: false }).limit(100),
      db.from("payments")
        .select("id,order_id,provider,reference,amount,status,created_at")
        .order("created_at", { ascending: false }).limit(100),
    ]);
    if (transferError || paymentsError) throw transferError || paymentsError;
    const ids = [...new Set([...(transfers ?? []), ...(payments ?? [])].map(row => row.order_id))];
    const { data: orders, error: ordersError } = ids.length
      ? await db.from("orders").select("id,order_number,payment_status,demo").in("id", ids)
      : { data: [], error: null };
    if (ordersError) throw ordersError;
    const orderMap = new Map((orders ?? []).map(order => [order.id, order]));
    const all = [
      ...(transfers ?? []).map(t => ({ ...t, key: `transfer-${t.id}`, method: t.method,
        reference: "", kind: "manual" as const })),
      ...(payments ?? []).map(p => ({ ...p, key: `payment-${p.id}`,
        method: p.provider, proof_path: null, kind: "gateway" as const })),
    ].filter(row => {
      const order = orderMap.get(row.order_id);
      if (!order || order.demo) return false;
      return [order.order_number, row.method, row.status, row.reference ?? ""]
        .join(" ").toLocaleLowerCase("ar").includes(needle);
    }).sort((a,b) => b.created_at.localeCompare(a.created_at));
    const pending = all.filter(row => row.kind === "manual" && row.status === "pending").length;
    const mismatches = all.filter(row => {
      const orderStatus = orderMap.get(row.order_id)?.payment_status;
      if (!orderStatus) return false;
      return (row.kind === "gateway" && row.status === "paid" && orderStatus !== "paid")
        || (row.kind === "manual" && row.status === "verified" && orderStatus !== "paid");
    });
    const flagged = new Set(mismatches.map(row => row.key));
    return <div className="stack mopc-ops">
      <div className="mopc-ops-kpis">
        <div><small>معاملات معروضة</small><strong>{all.length}</strong></div>
        <div><small>تحويلات تنتظر المراجعة</small><strong>{pending}</strong></div>
        <div><small>مدفوعات مسجلة</small><strong>{all.filter(r => r.kind === "gateway" && r.status === "paid").length}</strong></div>
        <div><small>اختلافات تحتاج مراجعة</small><strong>{mismatches.length}</strong></div>
      </div>
      <section className="panel">
        <Head title="مركز المدفوعات" detail="معاملات فعلية من التحويلات اليدوية وبوابة الدفع. حالات عدم التطابق تحتاج مراجعة يدوية؛ هذه الصفحة لا تنفذ تسوية بنكية ولا تعتمد إيصالات تلقائيًا." />
        <Toolbar view="payments" value={search} placeholder="ابحث برقم الطلب أو الطريقة أو الحالة" />
        <div className="mopc-ops-scroll"><table><thead><tr>
          <th>التاريخ</th><th>الطلب</th><th>الطريقة</th><th>المبلغ</th>
          <th>حالة المعاملة</th><th>حالة الطلب</th><th>المراجعة</th><th>الإيصال</th><th>الإجراء</th>
        </tr></thead><tbody>{all.map(row => {
          const order = orderMap.get(row.order_id);
          return <tr key={row.key}>
            <td>{dateLabel(row.created_at)}</td>
            <td><strong>#{order?.order_number ?? "—"}</strong></td>
            <td>{paymentLabels[row.method] ?? cut(row.method)}</td>
            <td>{money(row.amount, "ar")}</td>
            <td><span className={`mopc-ops-pill ${row.status === "paid" || row.status === "verified" ? "is-ok" : ""}`}>{statusLabels[row.status] ?? cut(row.status)}</span></td>
            <td>{statusLabels[order?.payment_status ?? ""] ?? cut(order?.payment_status)}</td>
            <td>{flagged.has(row.key) ? <span className="mopc-ops-pill">اختلاف يحتاج مراجعة</span> : "—"}</td>
            <td>{row.kind === "manual" && row.proof_path
              ? <a href={`/api/payment-proof?id=${row.id}`} target="_blank" rel="noreferrer">فتح الإيصال ↗</a> : "—"}</td>
            <td><Link href={`/admin?module=orders&id=${encodeURIComponent(row.order_id)}`}>مراجعة الطلب ←</Link></td>
          </tr>;
        })}</tbody></table></div>
        {!all.length && <Empty text="مفيش معاملات مطابقة. النتائج مقتصرة على أحدث 100 تحويل و100 حركة دفع." />}
      </section>
    </div>;
  }
  if (view === "inventory") {
    const [{ data: products, error }, { data: quantities, error: stockError }, { count: reservations, error: reservationError }] = await Promise.all([
      db.from("products").select("id,sku,name,manufacturer,price,status,orderable,demo")
        .eq("demo", false).order("created_at", { ascending: false }).limit(500),
      db.from("product_inventory").select("product_id,quantity,low_stock_threshold").limit(5000),
      db.from("order_inventory_reservations").select("*", { count: "exact", head: true }).is("released_at", null),
    ]);
    if (error || stockError || reservationError) throw error || stockError || reservationError;
    const qtyMap = new Map((quantities ?? []).map(row => [row.product_id, row]));
    const rows = (products ?? []).filter(p =>
      [p.sku, p.manufacturer, p.name?.ar, p.name?.en, p.status]
        .join(" ").toLocaleLowerCase("ar").includes(needle));
    const counts = rows.map(p => qtyMap.get(p.id)?.quantity ?? null);
    const low = rows.filter(p => {
      const stock = qtyMap.get(p.id);
      return stock?.quantity !== null && stock?.quantity !== undefined
        && stock.quantity <= stock.low_stock_threshold;
    }).length;
    return <div className="stack mopc-ops">
      <div className="mopc-ops-kpis">
        <div><small>منتجات معروضة</small><strong>{rows.length}</strong></div>
        <div><small>مخزون منخفض / نفد</small><strong>{low}</strong></div>
        <div><small>لم يتم جردها</small><strong>{counts.filter(v => v === null).length}</strong></div>
        <div><small>حجوزات نشطة</small><strong>{reservations ?? 0}</strong></div>
      </div>
      <section className="panel">
        <Head title="إدارة المخزون الفعلي" detail="أدخل الكمية اللي اتأكدت منها، وحد التنبيه لكل منتج. الكمية الفاضية معناها لم يتم جرد المنتج. عند تأكيد الطلب يتم خصم الكمية المجرودة مرة واحدة، وعند الإلغاء يتم إرجاعها. المرتجعات تتطلب فحصًا وجردًا يدويًا، ولا يوجد خصم عند إنشاء الطلب." />
        <Toolbar view="inventory" value={search} placeholder="SKU أو اسم القطعة أو البراند" />
        <div className="mopc-ops-scroll"><table><thead><tr>
          <th>SKU</th><th>القطعة</th><th>البراند</th><th>السعر</th><th>الحالة</th>
          <th>الكمية</th><th>حد التنبيه</th><th>حفظ المخزون</th><th>المنتج</th>
        </tr></thead><tbody>{rows.map(p => {
          const stock = qtyMap.get(p.id);
          const quantity = stock?.quantity ?? null;
          const threshold = stock?.low_stock_threshold ?? 5;
          return <tr key={p.id}>
            <td><strong dir="ltr">{p.sku}</strong></td>
            <td>{p.name?.ar || p.name?.en || "بدون اسم"}</td>
            <td>{p.manufacturer || "—"}</td>
            <td>{money(p.price, "ar")}</td>
            <td><span className={`mopc-ops-pill ${quantity !== null && quantity > threshold ? "is-ok" : ""}`}>
              {quantity === null ? "غير مجرود" : quantity === 0 ? "نفد" : quantity <= threshold ? "مخزون منخفض" : "متوفر"}
            </span></td>
            <td colSpan={3}><AdminInventoryEditor key={p.id + ":" + (stock?.quantity ?? "unknown") + ":" + threshold}
              productId={p.id} quantity={quantity} threshold={threshold} /></td>
            <td><Link href={`/admin?module=products&id=${encodeURIComponent(p.id)}`}>تعديل ←</Link></td>
          </tr>;
        })}</tbody></table></div>
        {!rows.length && <Empty text="لا توجد منتجات مطابقة في أحدث 500 منتج. ابحث أو افتح صفحة المنتجات." />}
      </section>
    </div>;
  }
  const { data: audit, error } = await db.from("admin_audit_logs")
    .select("id,user_id,action,details,created_at")
    .order("created_at", { ascending: false }).limit(150);
  if (error) throw error;
  const events = (audit ?? []).filter(entry =>
    [entry.action, JSON.stringify(entry.details ?? {})]
      .join(" ").toLocaleLowerCase("ar").includes(needle));
  return <section className="panel mopc-ops">
    <Head title="سجل عمليات الإدارة" detail="أحدث 150 عملية إدارية مسجلة فعليًا، للمتابعة والمراجعة. العرض للمديرين فقط؛ لا توجد إمكانية حذف السجلات من هذه الصفحة." />
    <Toolbar view="audit" value={search} placeholder="بحث بنوع العملية أو مرجعها" />
    <div className="mopc-ops-scroll"><table><thead><tr>
      <th>الوقت</th><th>العملية</th><th>المدير</th><th>التفاصيل</th>
    </tr></thead><tbody>{events.map(event => <tr key={event.id}>
      <td>{dateLabel(event.created_at)}</td>
      <td><strong>{cut(event.action, 55)}</strong></td>
      <td><span dir="ltr">{cut(event.user_id, 8)}…</span></td>
      <td className="mopc-ops-details">{cut(JSON.stringify(event.details ?? {}), 180)}</td>
    </tr>)}</tbody></table></div>
    {!events.length && <Empty text="لا توجد عمليات مطابقة في أحدث 150 سجل." />}
  </section>;
}
