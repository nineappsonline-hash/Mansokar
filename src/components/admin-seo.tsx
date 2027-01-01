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
        <h2 id="peugeot-seo-coverage">تغطية بيجو في SEO — بيانات الكتالوج الفعلية</h2>
        <p>التقرير ده بيقرأ قاعدة المنتجات مباشرة. المنتجات اللي اسمها فيه «بيجو» مش بتتحسب كتوافق مؤكد إلا لو ليها ربط مسجل بالموديل.</p>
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
        <div style={{overflowX:"auto"}}>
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
          <div style={{overflowX:"auto"}}>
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
    <div className="stack">
      <section className="panel stack">
        <h2>SEO & AI discovery readiness</h2>
        <p>
          Current canonical origin: {siteOrigin()} · Migration target:{" "}
          {TARGET_ORIGIN}
        </p>
        <p>
          Domain cutover:{" "}
          {process.env.SEO_DOMAIN_MIGRATION === "true"
            ? "enabled"
            : "awaiting domain preflight and owner approval"}
          . Indexing launch flag: {indexingApproved() ? "enabled" : "disabled"}.
        </p>
        <p>
          {pages.length} eligible canonical page records. Sitemaps include only
          available translations; empty model pages are excluded.
        </p>
        <nav className="admin-nav">
          <a href="/sitemap.xml">Sitemap index</a>
          <a href="/sitemaps/products.xml">Products</a>
          <a href="/sitemaps/vehicles.xml">Vehicles</a>
          <a href="/sitemaps/guides.xml">Guides</a>
          <Link href="/ar/site-map">HTML site map</Link>
          <a href="/api/admin-seo-report">Download audit</a>
        </nav>
        <p>
          Search Console verification token:{" "}
          {process.env.GOOGLE_SITE_VERIFICATION
            ? "configured; ownership and data still require verification"
            : "not configured"}
          . GA4 ID:{" "}
          {process.env.NEXT_PUBLIC_GA4_ID
            ? "configured; collection requires consent"
            : "not configured"}
          .
        </p>
        <p>
          Merchant feed:{" "}
          {process.env.MERCHANT_FEED_ENABLED === "true"
            ? "flag enabled; policy and verified data gates still apply"
            : "disabled pending eligibility, shipping, policy and stock verification"}
          . <a href="/api/admin/merchant-readiness">Merchant eligibility report</a>
          {" · "}<a href="/api/merchant-feed?locale=ar">Arabic product feed</a>
          {" · "}<a href="/api/merchant-feed?locale=en">English product feed</a>
          {" · "}<Link href="/admin?module=settings">Review checkout readiness</Link>
          .
        </p>
        <p>
          Search ranks, impressions and AI citations are not measured by this
          app without connected external accounts. No historical values are
          fabricated.
        </p>
      </section>
      <AdminPeugeotCoverage />
      <AdminSeoDashboard rows={rows} />
    </div>
  );
}
