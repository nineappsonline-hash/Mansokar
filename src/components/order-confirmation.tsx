import Link from "next/link";
import {
  Check,
  CreditCard,
  LockKeyhole,
  CarFront,
  ReceiptText,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { ReactNode } from "react";
import { money, type Locale } from "@/lib/catalog";
import type { OrderItemSnapshot } from "@/lib/order-item-details";
import styles from "./order-confirmation.module.css";
import { SaveOrderLink } from "./save-order-link";

type Order = {
  order_number: string;
  total: number;
  subtotal: number;
  discount: number;
  shipping_amount: number;
  demo: boolean;
  carrier: string | null;
  tracking_number: string | null;
};
type Item = {
  snapshot: OrderItemSnapshot;
  photo?: string;
  vehicles: { id: string; name: string; years: string }[];
  quantity: number;
};

export function OrderConfirmation({
  locale,
  order,
  items,
  children,
}: {
  locale: Locale;
  order: Order;
  items: Item[];
  children: ReactNode;
}) {
  const ar = locale === "ar";
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className={`shell ${styles.page}`} dir={ar ? "rtl" : "ltr"}>
      <header className={styles.hero}>
        <span className={styles.check}>
          <Check size={32} strokeWidth={2.4} aria-hidden="true" />
        </span>
        <div>
          <span className={styles.eyebrow}>
            {ar ? "طلبك عندنا" : "YOUR ORDER"}
          </span>
          <h1 style={{ color: "#fff" }}>{ar ? "تفاصيل طلبك" : "Your order details"}</h1>
          <p>
            {ar
              ? "تابع حالة طلبك والدفع من هنا، واحتفظ بالرابط علشان ترجع له في أي وقت."
              : "Check your order and payment status here. Save this link to come back anytime."}
          </p>
        </div>
        <div className={styles.orderNumber}>
          <span>{ar ? "رقم الطلب" : "Order number"}</span>
          <strong dir="ltr">{order.order_number}</strong>
        </div>
      </header>
      <SaveOrderLink locale={locale} />
      {order.demo && <p className={styles.demo}>DEMO ORDER / طلب تجريبي</p>}
      <div className={styles.layout}>
        <div className={styles.main}>
          <section
            className={styles.card}
            aria-labelledby="order-status-heading"
          >
            <div className={styles.cardHeading}>
              <span className={styles.icon}>
                <CreditCard size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 id="order-status-heading">
                  {ar ? "حالة الطلب والدفع" : "Order & payment status"}
                </h2>
                <p>
                  {ar
                    ? "آخر تحديث لحالة طلبك"
                    : "The latest status of your order"}
                </p>
              </div>
            </div>
            <div className={styles.payment}>{children}</div>
          </section>
          <section
            className={styles.card}
            aria-labelledby="order-items-heading"
          >
            <div className={styles.cardHeading}>
              <span className={styles.icon}>
                <ShoppingBag size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 id="order-items-heading">
                  {ar ? "تفاصيل المنتجات" : "Your items"}
                </h2>
                <p>
                  {ar
                    ? `${count} قطعة في طلبك`
                    : `${count} items in your order`}
                </p>
              </div>
            </div>
            <ul className={styles.items}>
              {items.map((item, index) => (
                <li key={index} className={styles.item}>
                  <div className={styles.productPhoto}>
                    <img
                      src={item.photo ?? "/images/part-placeholder.svg"}
                      alt={item.snapshot.name[locale]}
                      width={112}
                      height={112}
                      loading="lazy"
                    />
                  </div>
                  <div className={styles.itemDetails}>
                    <h3>{item.snapshot.name[locale]}</h3>
                    <div className={styles.vehicles}>
                      {item.vehicles.length ? (
                        item.vehicles.map((vehicle) => (
                          <div className={styles.vehicle} key={vehicle.id}>
                            <CarFront size={15} aria-hidden="true" />
                            <span>{vehicle.name}</span>
                            <bdi>
                              {vehicle.years ||
                                (item.snapshot.vehicle?.model_id === vehicle.id ? (ar ? "الموديل المسجّل" : "Recorded model") : (ar ? "كل السنوات" : "All years"))}
                            </bdi>
                          </div>
                        ))
                      ) : (
                        <span>
                          {ar
                            ? "بيانات توافق العربية غير مسجلة"
                            : "Vehicle compatibility not recorded"}
                        </span>
                      )}
                    </div>
                    <span className={styles.quantity}>
                      {ar ? "الكمية" : "Qty"} <b>{item.quantity}</b>
                    </span>
                  </div>
                  <strong className={styles.itemPrice}>
                    {money(item.snapshot.price * item.quantity, locale)}
                  </strong>
                </li>
              ))}
            </ul>
          </section>
          {order.tracking_number && (
            <section className={styles.tracking}>
              <Truck size={23} aria-hidden="true" />
              <div>
                <h2>{ar ? "بيانات الشحنة" : "Shipment details"}</h2>
                <p>
                  {order.carrier} <bdi>{order.tracking_number}</bdi>
                </p>
              </div>
            </section>
          )}
        </div>
        <aside className={styles.sidebar}>
          <section
            className={`${styles.card} ${styles.summary}`}
            aria-labelledby="order-summary-heading"
          >
            <div className={styles.cardHeading}>
              <ReceiptText size={23} aria-hidden="true" />
              <h2 id="order-summary-heading">
                {ar ? "ملخص الحساب" : "Order summary"}
              </h2>
            </div>
            <dl className={styles.totals}>
              <div>
                <dt>{ar ? "إجمالي المنتجات" : "Subtotal"}</dt>
                <dd>{money(order.subtotal, locale)}</dd>
              </div>
              <div>
                <dt>{ar ? "مصاريف التوصيل" : "Delivery"}</dt>
                <dd>{money(order.shipping_amount, locale)}</dd>
              </div>
              <div>
                <dt>{ar ? "الخصم" : "Discount"}</dt>
                <dd>
                  {order.discount > 0 ? "− " : ""}
                  {money(order.discount, locale)}
                </dd>
              </div>
              <div className={styles.total}>
                <dt>{ar ? "الإجمالي النهائي" : "Total"}</dt>
                <dd>{money(order.total, locale)}</dd>
              </div>
            </dl>
            <p className={styles.secure}>
              <LockKeyhole size={15} aria-hidden="true" />
              {ar
                ? "بيانات طلبك خاصة وآمنة"
                : "Your order details are private and secure"}
            </p>
          </section>
          <Link className={styles.shop} href={`/${locale}/catalog`}>
            <ShoppingBag size={18} aria-hidden="true" />
            {ar ? "كمّل تسوّق" : "Continue shopping"}
          </Link>
        </aside>
      </div>
      <p className={styles.privacy}>
        <LockKeyhole size={16} aria-hidden="true" />
        {ar
          ? "الرابط ده خاص بطلبك. احتفظ بيه لمتابعة الحالة، وما تشاركوش مع الآخرين."
          : "This link is private to your order. Save it to track the status and do not share it with others."}
      </p>
    </div>
  );
}
