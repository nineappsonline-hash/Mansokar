import styles from "./admin-operations.module.css";
import Link from "next/link";
import { service } from "@/lib/db";
import { money } from "@/lib/catalog";

const orderLabels: Record<string, string> = {
  pending_confirmation: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  processing: "جاري التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  returned: "مرتجع",
};

export async function AdminOverview() {
  const db = service();
  const [
    newOrders,
    processingOrders,
    pendingTransfers,
    openMessages,
    openInquiries,
    latestOrders,
  ] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation").eq("demo", false),
    db.from("orders").select("id", { count: "exact", head: true }).in("status", ["confirmed", "processing", "shipped"]).eq("demo", false),
    db.from("manual_transfers").select("id,orders!inner(id)", { count: "exact", head: true }).eq("status", "pending").eq("orders.demo",false),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status","new"),
    db.from("part_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("orders").select("id,order_number,status,payment_status,total,created_at,customer").eq("demo", false).order("created_at", { ascending: false }).limit(6),
  ]);
  const results = [newOrders, processingOrders, pendingTransfers, openMessages, openInquiries, latestOrders];
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;

  const cards = [
    { label: "طلبات تحتاج تأكيد", count: newOrders.count ?? 0, href: "/admin?module=orders&status=pending_confirmation" },
    { label: "طلبات قيد التنفيذ", count: processingOrders.count ?? 0, href: "/admin?module=orders&status=active" },
    { label: "تحويلات تنتظر المراجعة", count: pendingTransfers.count ?? 0, href: "/admin?module=payments&status=pending_transfer" },
    { label: "رسائل جديدة", count: openMessages.count ?? 0, href: "/admin?module=messages&status=new" },
    { label: "استفسارات جديدة", count: openInquiries.count ?? 0, href: "/admin?module=inquiries&status=pending" },
  ];
  return (
    <div className={`stack admin-overview-redesign ${styles.workspace}`} lang="ar" dir="rtl">
      <section className="panel stack admin-overview-section">
        <div className={styles.heading}><h2>المهام الحالية</h2></div>
        <div className={styles.metrics}>
          {cards.map((card) => (
            <Link className={styles.metric} key={card.label} href={card.href} style={{ textDecoration: "none", color: "inherit" }}>
              <span className={styles.metricLabel}>{card.label}</span>
              <strong className={styles.metricValue}>{card.count.toLocaleString("ar-EG")}</strong>
              <span className={styles.metricLink}>التفاصيل ←</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="panel stack">
        <div className={styles.heading}>
          <h2>آخر الطلبات</h2><Link href="/admin?module=orders">عرض كل الطلبات</Link>
        </div>
        {latestOrders.data?.length ? (
          <div className={styles.tableScroll}>
            <table>
              <thead><tr><th>رقم الطلب</th><th>العميل</th><th>الحالة</th><th>الدفع</th><th>الإجمالي</th><th>التفاصيل</th></tr></thead>
              <tbody>
                {latestOrders.data.map((order) => (
                  <tr key={order.id}>
                    <td><bdi>{order.order_number}</bdi></td>
                    <td>{(order.customer as { name?: string } | null)?.name ?? "—"}</td>
                    <td>{orderLabels[order.status] ?? order.status.replaceAll("_", " ")}</td>
                    <td>{order.payment_status === "paid" ? "مدفوع" : ["pending", "unpaid"].includes(order.payment_status) ? "بانتظار الدفع" : order.payment_status.replaceAll("_", " ")}</td>
                    <td>{money(order.total, "ar")}</td>
                    <td><Link href={`/admin?module=orders&id=${order.id}`}>فتح الطلب</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="notice">لسه مفيش طلبات حقيقية. أول طلب جديد هيظهر هنا تلقائيًا.</p>}
      </section>
      <Link className={styles.quickLink} href="/admin?module=reports">تقارير المبيعات والتحصيل ←</Link>
    </div>
  );
}
