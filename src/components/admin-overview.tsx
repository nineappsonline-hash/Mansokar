import styles from "./admin-operations.module.css";
import Link from "next/link";
import { ArrowUpLeft, ShoppingBag, CreditCard, Inbox, MessageCircle, Truck, BarChart3, Package, Boxes } from "lucide-react";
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
    { icon: ShoppingBag, label: "طلبات تحتاج تأكيد", count: newOrders.count ?? 0, href: "/admin?module=orders&status=pending_confirmation" },
    { icon: Truck, label: "طلبات قيد التنفيذ", count: processingOrders.count ?? 0, href: "/admin?module=orders&status=active" },
    { icon: CreditCard, label: "تحويلات تحتاج مراجعة", count: pendingTransfers.count ?? 0, href: "/admin?module=payments&status=pending_transfer" },
    { icon: Inbox, label: "رسائل جديدة", count: openMessages.count ?? 0, href: "/admin?module=messages&status=new" },
    { icon: MessageCircle, label: "استفسارات جديدة", count: openInquiries.count ?? 0, href: "/admin?module=inquiries&status=pending" },
  ];
  return (
    <div className={styles.dashboard} lang="ar" dir="rtl">
      <section className={styles.taskBoard} aria-label="المهام الحالية">
        <div className={styles.taskTitle}><div><h2>مركز العمليات</h2><p>المهام اللي محتاجة متابعة</p></div><span className={styles.taskCount}><bdi>{cards.reduce((sum, card) => sum + card.count, 0)}</bdi> مهمة</span></div>
        <div className={styles.taskRows}>
          {cards.map(({icon: Icon, ...card}) => (
            <Link className={styles.taskRow} key={card.label} href={card.href} data-pending={card.count>0}>
              <span className={styles.taskIcon}><Icon size={20} strokeWidth={1.6}/></span>
              <span>{card.label}</span>
              <strong><bdi>{card.count.toLocaleString("en-EG")}</bdi></strong>
              <ArrowUpLeft size={17} strokeWidth={1.7}/>
            </Link>
          ))}
        </div>
      </section>
      <section className={styles.recentBoard}>
        <div className={styles.boardHeading}><h2>آخر الطلبات</h2><Link href="/admin?module=orders">كل الطلبات <ArrowUpLeft size={15}/></Link></div>
        {latestOrders.data?.length ? (
          <div className={styles.tableScroll}>
            <table>
              <thead><tr><th>الطلب</th><th>الحالة</th><th>الإجمالي</th><th><span className="sr-only">التفاصيل</span></th></tr></thead>
              <tbody>
                {latestOrders.data.map((order) => (
                  <tr key={order.id}>
                    <td><Link className={styles.orderRef} href={`/admin?module=orders&id=${order.id}`}><bdi>{order.order_number}</bdi></Link><small className={styles.orderCustomer}>{(order.customer as { name?: string } | null)?.name ?? "—"}</small></td>
                    <td><span className={styles.orderState} data-status={order.status}>{orderLabels[order.status] ?? order.status.replaceAll("_", " ")}</span><small className={styles.orderCustomer}>{order.payment_status === "paid" ? "مدفوع" : ["pending", "unpaid"].includes(order.payment_status) ? "بانتظار الدفع" : order.payment_status.replaceAll("_", " ")}</small></td>
                    <td><strong>{money(order.total, "ar")}</strong></td>
                    <td><Link className={styles.orderArrow} href={`/admin?module=orders&id=${order.id}`} aria-label={`فتح الطلب ${order.order_number}`}><ArrowUpLeft size={18}/></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.boardEmpty}>مفيش طلبات حقيقية لسه.</p>}
      </section>
      <section className={styles.quickActions}><h2>وصول سريع</h2><div>
        <Link href="/admin?module=products"><Package size={20} strokeWidth={1.6}/>المنتجات<ArrowUpLeft size={16}/></Link>
        <Link href="/admin?module=inventory"><Boxes size={20} strokeWidth={1.6}/>المخزون<ArrowUpLeft size={16}/></Link>
        <Link href="/admin?module=reports"><BarChart3 size={20} strokeWidth={1.6}/>تقارير المبيعات<ArrowUpLeft size={16}/></Link>
      </div></section>
    </div>
  );
}
