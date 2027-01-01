import styles from "./admin-operations.module.css";
import Link from "next/link";
import { allRows, service } from "@/lib/db";
import { money } from "@/lib/catalog";
import { AdminInventoryEditor } from "./admin-inventory-editor";

// These are live, read-only operational views. All changes continue through
// the existing authenticated, audited order/product actions.
type View = "payments" | "inventory" | "audit";
const dateLabel = (value: string) =>
  new Date(value).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
const paymentLabels: Record<string, string> = {
  card: "بطاقة / تقسيط", installments: "تقسيط", instapay: "InstaPay",
  wallet: "محفظة إلكترونية", cod: "الدفع عند الاستلام",
};
const statusLabels: Record<string, string> = {
  pending: "بانتظار المراجعة", verified: "مقبول", rejected: "مرفوض",
  paid: "مدفوع", unpaid: "غير مدفوع", failed: "فشل الدفع",
  refunded: "مسترد", partially_refunded: "مسترد جزئيًا",
};
const cut = (value: unknown, max = 90) =>
  typeof value === "string" ? value.slice(0, max) : "—";
function Toolbar({ view, value, placeholder }: { view: View; value: string; placeholder: string }) {
  return <form className={`mopc-ops-toolbar ${styles.toolbar}`} action="/admin" method="get">
    <input type="hidden" name="module" value={view} />
    <input type="search" name="q" defaultValue={value} maxLength={80}
      placeholder={placeholder} aria-label="البحث" />
    <button className="button" type="submit">بحث</button>
    {value && <Link className="button secondary" href={`/admin?module=${view}`}>مسح البحث</Link>}
  </form>;
}
function DownloadReport({ view }: { view: View }) {
  return <a className={styles.quickLink} href={`/api/admin-operations-export?view=${view}`} download>
    تصدير CSV
  </a>;
}
function Head({ title, detail }: { title: string; detail: string }) {
  return <div className={styles.headingBlock}><h2>{title}</h2><p>{detail}</p></div>;
}
function Empty({ text }: { text: string }) { return <p className="notice">{text}</p>; }
const PAGE_SIZE = 50;
function Pagination({ view, search, current, total, status }: { view: View; search: string; current: number; total: number; status?: string }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages < 2) return null;
  const url = (p: number) => "/admin?" + new URLSearchParams({
    module: view, ...(search ? { q: search } : {}), ...(status?{status}:{}), page: String(p),
  }).toString();
  return <nav className="mopc-ops-pagination" aria-label="صفحات النتائج">
    <span>صفحة {current} من {pages} · {total.toLocaleString("en-EG")} نتيجة</span>
    {current > 1 ? <Link href={url(current - 1)}>السابق</Link> : <span aria-disabled="true">السابق</span>}
    {current < pages ? <Link href={url(current + 1)}>التالي</Link> : <span aria-disabled="true">التالي</span>}
  </nav>;
}
export async function AdminOperations({ view, search = "", page = "1", status }: { view: View; search?: string; page?: string; status?: string }) {
  const db = service();
  const needle = search.trim().toLocaleLowerCase("ar").slice(0, 80);
  const requestedPage = Number(page);
  const current = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10000) : 1;
  const paged = <T,>(rows: T[]) => rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  if (view === "payments") {
    const [transfers, payments] = await Promise.all([
      allRows<{ id: string; order_id: string; method: string; amount: number; status: string; proof_path: string | null; created_at: string }>(
        "manual_transfers", "id,order_id,method,amount,status,proof_path,created_at"),
      allRows<{ id: string; order_id: string; provider: string; reference: string | null; amount: number; status: string; created_at: string }>(
        "payments", "id,order_id,provider,reference,amount,status,created_at"),
    ]);
    const ids = [...new Set([...transfers, ...payments].map(row => row.order_id))];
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
      if(status==="pending_transfer"&&(row.kind!=="manual"||row.status!=="pending"))return false;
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
    return <div className={`stack mopc-ops ${styles.workspace}`}>
      <div className={`mopc-ops-kpis ${styles.metrics}`}>
        <div><small>معاملات معروضة</small><strong>{all.length}</strong></div>
        <div><small>تحويلات تنتظر المراجعة</small><strong>{pending}</strong></div>
        <div><small>مدفوعات مسجلة</small><strong>{all.filter(r => r.kind === "gateway" && r.status === "paid").length}</strong></div>
        <div><small>اختلافات تحتاج مراجعة</small><strong>{mismatches.length}</strong></div>
      </div>
      <section className="panel">
        {status==="pending_transfer"&&<Link className="button secondary" href="/admin?module=payments">عرض كل المدفوعات</Link>}
        <Head title="المدفوعات" detail="راجع التحويلات ومعاملات الدفع. الاختلافات تتطلب مراجعة يدوية؛ لا اعتماد تلقائي أو تسوية بنكية." />
        <DownloadReport view="payments" />
        <Toolbar view="payments" value={search} placeholder="ابحث برقم الطلب أو الطريقة أو الحالة" />
        <div className={`mopc-ops-scroll ${styles.tableScroll}`}><table><thead><tr>
          <th>التاريخ</th><th>الطلب</th><th>الطريقة</th><th>المبلغ</th>
          <th>حالة المعاملة</th><th>حالة الطلب</th><th>المراجعة</th><th>الإيصال</th><th>الإجراء</th>
        </tr></thead><tbody>{paged(all).map(row => {
          const order = orderMap.get(row.order_id);
          return <tr key={row.key}>
            <td>{dateLabel(row.created_at)}</td>
            <td><strong>#{order?.order_number ?? "—"}</strong></td>
            <td>{paymentLabels[row.method] ?? cut(row.method)}</td>
            <td>{money(row.amount, "ar")}</td>
            <td><span className={`mopc-ops-pill ${row.status === "paid" || row.status === "verified" ? "is-ok" : ""}`}>{statusLabels[row.status] ?? cut(row.status)}</span></td>
            <td>{statusLabels[order?.payment_status ?? ""] ?? cut(order?.payment_status)}</td>
            <td>{flagged.has(row.key) ? <span className="mopc-ops-pill">يحتاج مراجعة</span> : "—"}</td>
            <td>{row.kind === "manual" && row.proof_path
              ? <a href={`/api/payment-proof?id=${row.id}`} target="_blank" rel="noreferrer">فتح الإيصال ↗</a> : "—"}</td>
            <td><Link href={`/admin?module=orders&id=${encodeURIComponent(row.order_id)}`}>مراجعة الطلب ←</Link></td>
          </tr>;
        })}</tbody></table></div>
        {!all.length && <Empty text="مفيش معاملات مطابقة للبحث." />}
        <Pagination view="payments" search={search} current={current} total={all.length} status={status} />
      </section>
    </div>;
  }
  if (view === "inventory") {
    const [products, quantities, { count: reservations, error: reservationError }, { data: movements, error: movementsError }] = await Promise.all([
      allRows<{id:string;sku:string;name:{ar?:string;en?:string};manufacturer:string;price:number;status:string;orderable:boolean;demo:boolean}>("products", "id,sku,name,manufacturer,price,status,orderable,demo", {demo: false}),
      allRows<{product_id:string;quantity:number|null;low_stock_threshold:number}>("product_inventory", "product_id,quantity,low_stock_threshold"),
      db.from("order_inventory_reservations").select("*", { count: "exact", head: true }).is("released_at", null),
      db.from("order_inventory_reservations").select("order_id,product_id,quantity,reserved_at,released_at").order("reserved_at", { ascending: false }).limit(15),
    ]);
    if (reservationError || movementsError) throw reservationError || movementsError;
    const qtyMap = new Map(quantities.map(row => [row.product_id, row]));
    const rows = products.filter(p =>
      [p.sku, p.manufacturer, p.name?.ar, p.name?.en, p.status]
        .join(" ").toLocaleLowerCase("ar").includes(needle));
    const counts = rows.map(p => qtyMap.get(p.id)?.quantity ?? null);
    const low = rows.filter(p => {
      const stock = qtyMap.get(p.id);
      return stock?.quantity !== null && stock?.quantity !== undefined
        && stock.quantity <= stock.low_stock_threshold;
    }).length;
    return <div className={`stack mopc-ops ${styles.workspace}`}>
      <div className={`mopc-ops-kpis ${styles.metrics}`}>
        <div><small>منتجات معروضة</small><strong>{rows.length}</strong></div>
        <div><small>مخزون منخفض / نفد</small><strong>{low}</strong></div>
        <div><small>لم يتم جردها</small><strong>{counts.filter(v => v === null).length}</strong></div>
        <div><small>حجوزات نشطة</small><strong>{reservations ?? 0}</strong></div>
      </div>
      <section className="panel">
        <Head title="المخزون الفعلي" detail="الكمية الفارغة = غير مجرود. يُخصم المخزون عند التأكيد مرة واحدة ويُعاد عند الإلغاء؛ المرتجع يحتاج فحصًا وجردًا يدويًا. لا خصم عند إنشاء الطلب." />
        <DownloadReport view="inventory" />
        <Toolbar view="inventory" value={search} placeholder="SKU أو اسم القطعة أو البراند" />
        <div className={`mopc-ops-scroll ${styles.tableScroll}`}><table><thead><tr>
          <th>SKU</th><th>القطعة</th><th>البراند</th><th>السعر</th><th>الحالة</th>
          <th>الكمية</th><th>حد التنبيه</th><th>حفظ المخزون</th><th>المنتج</th>
        </tr></thead><tbody>{paged(rows).map(p => {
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
        {!rows.length && <Empty text="لا توجد منتجات مطابقة للبحث." />}
        <Pagination view="inventory" search={search} current={current} total={rows.length} />
      </section>
      <section className="panel">
        <Head title="حركة حجوزات المخزون" detail="آخر 15 حركة حجز مؤكدة. علامة «أُعيد» تعني أن الطلب أُلغي وأُعيدت كميته، والمرتجع لا يعود تلقائيًا قبل الفحص." />
        <div className={`mopc-ops-scroll ${styles.tableScroll}`}><table><thead><tr><th>الطلب</th><th>SKU المنتج</th><th>الكمية</th><th>تاريخ الحجز</th><th>الحالة</th></tr></thead><tbody>
          {(movements ?? []).map(m => <tr key={m.order_id + m.product_id}>
            <td><Link href={`/admin?module=orders&id=${m.order_id}`}>فتح الطلب ←</Link></td>
            <td dir="ltr">{m.product_id}</td><td>{m.quantity}</td>
            <td>{dateLabel(m.reserved_at)}</td>
            <td><span className={`mopc-ops-pill ${m.released_at ? "" : "is-ok"}`}>{m.released_at ? "أُعيد بعد الإلغاء" : "محجوز / مخصوم"}</span></td>
          </tr>)}
        </tbody></table></div>
        {!movements?.length && <Empty text="لا توجد حركات حجز حتى الآن." />}
      </section>
    </div>;
  }
  const audit = await allRows<{id:string;user_id:string|null;action:string;details:Record<string,unknown>;created_at:string}>(
    "admin_audit_logs", "id,user_id,action,details,created_at");
  const events = audit.filter(entry =>
    [entry.action, JSON.stringify(entry.details ?? {})]
      .join(" ").toLocaleLowerCase("ar").includes(needle));
  return <section className={`panel mopc-ops ${styles.workspace}`}>
    <Head title="سجل عمليات الإدارة" detail="عمليات الإدارة المسجلة فعليًا مع البحث في جميع السجلات. لا توجد إمكانية حذف العمليات من هذه الشاشة." />
        <DownloadReport view="audit" />
    <Toolbar view="audit" value={search} placeholder="بحث بنوع العملية أو مرجعها" />
    <div className={`mopc-ops-scroll ${styles.tableScroll}`}><table><thead><tr>
      <th>الوقت</th><th>العملية</th><th>المدير</th><th>التفاصيل</th>
    </tr></thead><tbody>{paged(events).map(event => <tr key={event.id}>
      <td>{dateLabel(event.created_at)}</td>
      <td><strong>{cut(event.action, 55)}</strong></td>
      <td><span dir="ltr">{cut(event.user_id, 8)}…</span></td>
      <td className="mopc-ops-details">{cut(JSON.stringify(event.details ?? {}), 180)}</td>
    </tr>)}</tbody></table></div>
    {!events.length && <Empty text="لا توجد عمليات مطابقة للبحث." />}
    <Pagination view="audit" search={search} current={current} total={events.length} />
  </section>;
}
