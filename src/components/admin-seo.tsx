import styles from "./admin-operations.module.css";
import Link from "next/link";
import { seoHealthData } from "@/lib/seo-health-data";
import { searchPages } from "@/lib/seo-pages";
import { siteOrigin, TARGET_ORIGIN, indexingApproved } from "@/lib/site-url";
import { AdminSeoDashboard } from "./admin-seo-dashboard";
import { AdminDuplicateProductReview } from "./admin-duplicate-product-review";
import { allRows, catalog, configured, vehicleCatalog } from "@/lib/db";
import { peugeotInventoryAudit } from "@/lib/peugeot-inventory-audit";
import type { Product } from "@/lib/catalog";

// This page is only rendered after /admin has called requireAdmin().
// The audit is read-only and never writes inferred fitment to the catalog.
async function AdminPeugeotCoverage() {
  if (!configured()) {
    return <section className="panel stack" dir="rtl"><h2>تغطية بيجو في البحث</h2><p>قاعدة البيانات مش متصلة حاليًا، ومينفعش نحدد توافقات من أسماء المنتجات.</p></section>;
  }
  try {
    const [{ brands, models, vehicles }, products, fitments] = await Promise.all([
      vehicleCatalog(),
      catalog({ all: true }),
      allRows<{ product_id: string; vehicle_config_id: string }>(
        "product_fitments", "product_id,vehicle_config_id"
      ),
    ]);
    const audit = peugeotInventoryAudit({
      brands, models, vehicles, products: products as Product[], fitments,
    });
    return (
      <section className="panel stack" dir="rtl" aria-labelledby="peugeot-seo-coverage">
        <h2 id="peugeot-seo-coverage">تغطية بيجو في البحث</h2>
        <p>التوافق المؤكد يتطلب ربطًا مسجلًا بالموديل، مش اسم المنتج فقط.</p>
        <div className="admin-nav">
          <strong>الماركة مسجلة: {audit.brandRegistered ? "نعم" : "لا"}</strong>
          <strong>موديلات مسجلة: {audit.modelCount}</strong>
          <strong>منتجات مؤهلة مرتبطة: {audit.eligibleProductsWithConfirmedPeugeotModel}</strong>
          <strong>صفحات موديلات مؤهلة: {audit.modelPagesReady}</strong>
          <strong>صفحات أقسام مميزة: {audit.modelCategoryPagesReady}</strong>
        </div>
        {!audit.brandRegistered && (
          <p className="notice">بيجو مش مسجلة كماركة في الكتالوج. أضف الماركة والموديلات الصحيحة من قسم السيارات، بعد مراجعة البيانات.</p>
        )}
        {audit.brandRegistered && audit.modelCount === 0 && (
          <p className="notice">الماركة موجودة لكن مفيش موديلات مسجلة ليها. راجع إعدادات السيارات قبل أي ربط منتجات.</p>
        )}
        {audit.brandRegistered && audit.modelCount > 0 && audit.modelPagesReady === 0 && (
          <p className="notice">الموديلات موجودة، لكن مفيش منتجات مؤهلة بتوافق مسجل. راجع العمود التالي والمنتجات المحتاجة مراجعة، وماتضيفش توافق افتراضي.</p>
        )}
        <div className={styles.tableScroll}>
          <table>
            <thead><tr><th>موديل بيجو</th><th>منتجات مؤهلة متوافقة</th><th>صفحة موديل</th><th>الأقسام</th></tr></thead>
            <tbody>
              {audit.models.map(model => (
                <tr key={model.modelId}>
                  <td><strong>{model.name.ar}</strong><br /><small dir="ltr">{model.slug}</small></td>
                  <td>{model.eligibleProducts}</td>
                  <td>{model.expectedModelSitemap ? <a href={`/ar/brands/peugeot/${encodeURIComponent(model.slug)}`} target="_blank" rel="noopener noreferrer">مؤهلة للظهور</a> : "لا توجد منتجات مؤهلة"}</td>
                  <td>{model.categories.map(cat => `${cat.slug}: ${cat.count}${cat.distinctIndexable ? " ✓" : ""}`).join(" · ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>منتجات بتذكر بيجو بدون ربط توافق مؤكد</h3>
        <p>إجمالي المنتجات المرشحة: {audit.unlinkedCandidateTotal} (منها {audit.unlinkedEligibleCount} مؤهلة SEO). ظاهر أول {audit.unlinkedCandidateCountSampled} منتج في الجدول، ويمكن تنزيل كل المرشحين CSV للمراجعة. الأسماء مش إثبات توافق.</p>
        {audit.unlinkedCandidates.length ? (
          <div className={styles.tableScroll}>
            <table>
              <thead><tr><th>المنتج</th><th>SKU</th><th>مؤهل SEO</th><th>الإجراء</th></tr></thead>
              <tbody>
                {audit.unlinkedCandidates.map(p => (
                  <tr key={p.id}>
                    <td>{p.name.ar}</td><td><bdi dir="ltr">{p.sku}</bdi></td>
                    <td>{p.seoEligible ? "نعم" : "لا"}</td>
                    <td><a href={`/admin?module=products&id=${encodeURIComponent(p.id)}&tab=vehicles`}>مراجعة السيارات والتوافق</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>مفيش منتجات مرشحة للمراجعة في العينة الحالية.</p>}
        <div className="admin-nav">
          <Link href="/admin?module=vehicles">إدارة السيارات والموديلات</Link>
          <a href="/api/admin/peugeot-seo-audit?format=csv">تنزيل كل منتجات بيجو المحتاجة مراجعة (CSV)</a>
          <a href="/api/admin/peugeot-seo-audit" target="_blank" rel="noopener noreferrer">عرض بيانات التدقيق JSON</a>
          <a href="/sitemaps/vehicles.xml" target="_blank" rel="noopener noreferrer">فحص Sitemap الموديلات</a>
        </div>
      </section>
    );
  } catch {
    return <section className="panel stack" dir="rtl"><h2>تغطية بيجو في SEO</h2><p>تعذر قراءة بيانات الكتالوج دلوقتي. ما اتغيرش أي ربط توافق أو منتج.</p></section>;
  }
}

export async function AdminSeo({ view }: { view?: string } = {}) {
  if (view === "duplicates") return <AdminDuplicateProductReview />;
  const [rows, pages] = await Promise.all([seoHealthData(), searchPages()]);
  return (
    <div className={`stack ${styles.workspace}`} dir="rtl" lang="ar">
      <section className="panel stack">
        <div className={styles.heading}><h2>جاهزية البحث والذكاء الاصطناعي</h2><span className={styles.tag}>{pages.length} صفحة مؤهلة</span></div>
        <div className={styles.metrics}>
          <div className={styles.metric}><small>الفهرسة</small><strong>{indexingApproved() ? "مفعلة" : "معطلة"}</strong></div>
          <div className={styles.metric}><small>Search Console</small><strong>{process.env.GOOGLE_SITE_VERIFICATION ? "الرمز مضبوط" : "غير مضبوط"}</strong></div>
          <div className={styles.metric}><small>GA4</small><strong>{process.env.NEXT_PUBLIC_GA4_ID ? "المعرّف مضبوط" : "غير مضبوط"}</strong></div>
          <div className={styles.metric}><small>Merchant feed</small><strong>{process.env.MERCHANT_FEED_ENABLED === "true" ? "مفعّل بالإعدادات" : "معطل"}</strong></div>
        </div>
        <nav className="admin-nav">
          <a href="/sitemap.xml">خريطة الموقع</a>
          <a href="/sitemaps/products.xml">المنتجات</a>
          <a href="/sitemaps/vehicles.xml">السيارات</a>
          <a href="/sitemaps/guides.xml">الأدلة</a>
          <Link href="/ar/site-map">خريطة HTML</Link>
          <a href="/api/admin-seo-report">تصدير التدقيق</a>
        </nav>
        <details className={styles.details}>
          <summary>تفاصيل النشر والربط الخارجي</summary>
          <p>النطاق الحالي: <bdi>{siteOrigin()}</bdi> · هدف النقل: <bdi>{TARGET_ORIGIN}</bdi></p>
          <p>تفعيل نقل النطاق: {process.env.SEO_DOMAIN_MIGRATION === "true" ? "مفعّل" : "في انتظار فحص النطاق وموافقة المالك"}.</p>
          <p>خريطة الموقع تتضمن الترجمات المتاحة وتستبعد الموديلات الفارغة. رمز Search Console لا يثبت الملكية أو توفر البيانات؛ جمع GA4 يحتاج الموافقة. أهلية Merchant تعتمد على السياسات والشحن والبيانات والمخزون المتحقق منه.</p>
          <p>ترتيب البحث والانطباعات واقتباسات الذكاء الاصطناعي تحتاج حسابات خارجية متصلة؛ لا توجد أرقام تقديرية مختلقة.</p>
          <nav className="admin-nav">
            <a href="/api/admin/merchant-readiness">تقرير أهلية Merchant</a>
            <a href="/api/merchant-feed?locale=ar">ملف المنتجات العربي</a>
            <a href="/api/merchant-feed?locale=en">ملف المنتجات الإنجليزي</a>
            <Link href="/admin?module=settings">جاهزية الدفع</Link>
          </nav>
        </details>
      </section>
      <AdminPeugeotCoverage />
      <AdminSeoDashboard rows={rows} />
    </div>
  );
}
