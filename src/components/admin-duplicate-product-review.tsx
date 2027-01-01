import Link from "next/link";
import styles from "./admin-duplicate-review.module.css";
import { allRows, publicProductFields } from "@/lib/db";
import type { Product } from "@/lib/catalog";
import {
  duplicateProductReview,
  type DuplicateReviewImage,
  type DuplicateReviewFitment,
  type DuplicateOrderReference,
  type DuplicateSavedCart,
} from "@/lib/duplicate-product-audit";

/** Only render after the parent /admin page has required administrator access.
 * Read-only, with no product modification or customer data disclosure.
 */
export async function AdminDuplicateProductReview() {
  let report: ReturnType<typeof duplicateProductReview>;
  try {
    const [products, images, fitments, orderItems, savedCarts] =
      await Promise.all([
        allRows<Product & { created_at?: string }>(
          "products",
          publicProductFields + ",created_at",
        ),
        allRows<DuplicateReviewImage>("product_images", "product_id,path"),
        allRows<DuplicateReviewFitment>(
          "product_fitments",
          "product_id,vehicle_config_id",
        ),
        allRows<DuplicateOrderReference>("order_items", "product_id"),
        allRows<DuplicateSavedCart>("member_carts", "items"),
      ]);
    report = duplicateProductReview(
      products,
      images,
      fitments,
      orderItems,
      savedCarts,
    );
  } catch {
    return (
      <section className="panel stack" dir="rtl">
        <h2>مراجعة المنتجات المكررة</h2>
        <p role="alert">
          تعذر قراءة تقرير التكرار من قاعدة البيانات حاليًا. لم يتم تعديل أي
          منتج.
        </p>
        <Link href="/admin?module=seo">الرجوع إلى SEO</Link>
      </section>
    );
  }
  return (
    <section className="panel stack" dir="rtl">
      <div className="admin-nav">
        <Link href="/admin?module=seo">العودة إلى لوحة SEO</Link>
        <a href="/api/admin/duplicate-product-review?format=csv">
          تحميل تقرير CSV
        </a>
      </div>
      <h2>مراجعة تكرارات المنتجات</h2>
      <p>مراجعة فقط، بدون حذف أو دمج تلقائي.</p>
      <div className={styles.metrics}>
        <strong>تحتاج مراجعة: {report.duplicateGroups}</strong>
        <strong>سجلات: {report.productRecords}</strong>
        <strong>اختلافات: {report.groupsWithCatalogDifferences}</strong>
        <strong>روابط موحدة: {report.groupsWithSeoRedirects}</strong>
        <strong>
          طلبات سابقة: {report.groupsWithHistoricalOrderReferences}
        </strong>
        <strong>سلات محفوظة: {report.groupsWithSavedCartReferences}</strong>
      </div>
      <details>
        <summary>قبل اعتماد أي دمج</summary>
        <p className="notice">
          أرقام الطلبات والسلات تخص الجداول المتاحة في قاعدة البيانات الحالية
          فقط، وليست ضمانًا بغياب ارتباطات في أي نظام خارجي. حتى لو كل الحقول
          متطابقة، لازم تتراجع روابط Google والمخزون والمورد قبل اختيار سجل
          أساسي.
        </p>
      </details>
      {report.groups.length ? (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>الشركة / رقم القطعة</th>
                <th>اختلافات الكتالوج</th>
                <th>الطلبات والسلات</th>
                <th>المنتجات المرتبطة</th>
              </tr>
            </thead>
            <tbody>
              {report.groups.slice(0, 100).map((group) => (
                <tr key={group.groupKey}>
                  <td>
                    <strong>{group.manufacturer}</strong>
                    <br />
                    <bdi dir="ltr">{group.partNumber}</bdi>
                  </td>
                  <td>
                    {group.seoRedirectActive
                      ? "✅ تم توحيد روابط المجموعة لمحركات البحث"
                      : "لم يتم توحيد روابط المجموعة بعد"}
                    <br />
                    {group.differences.length
                      ? group.differences.join(" · ")
                      : "لا توجد اختلافات تجارية في الحقول المفحوصة"}
                    <br />
                    <strong>السجل الأساسي المقترح:</strong>{" "}
                    <bdi dir="ltr">{group.suggestedPrimarySku}</bdi>
                    <br />
                    <small>
                      {group.suggestedPrimaryReason ===
                      "historical_order_reference"
                        ? "الأولوية لسجل مرتبط بطلب سابق"
                        : "الأولوية للسجل الأقدم"}
                      {" — اقتراح فقط، يتطلب اعتمادًا ومراجعة الروابط."}
                    </small>
                  </td>
                  <td>
                    بنود طلبات: {group.historicalOrderLineCount}
                    <br />
                    سلات محفوظة: {group.savedCartLineCount}
                  </td>
                  <td>
                    {group.products.map((p) => (
                      <div key={p.id} style={{ marginBottom: 12 }}>
                        <strong>{p.name}</strong>
                        <br />
                        <small>
                          SKU: <bdi dir="ltr">{p.sku}</bdi> | طلبات:{" "}
                          {p.historicalOrderLineCount} | سلات:{" "}
                          {p.savedCartCount} | صور: {p.photoCount} | توافقات:{" "}
                          {p.fitmentCount}
                        </small>
                        <br />
                        <Link
                          href={`/admin?module=products&id=${encodeURIComponent(p.id)}`}
                        >
                          مراجعة بيانات المنتج
                        </Link>
                        {" · "}
                        <Link
                          href={`/admin?module=products&id=${encodeURIComponent(p.id)}&tab=vehicles`}
                        >
                          مراجعة التوافق
                        </Link>
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          مفيش مجموعات تكرار حسب الشركة المصنعة ورقم القطعة في البيانات الحالية.
        </p>
      )}
      {report.groups.length > 100 && (
        <p>معروض أول 100 مجموعة. نزّل ملف CSV للاطلاع على كل السجلات.</p>
      )}
    </section>
  );
}
