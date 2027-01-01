"use client";
import styles from "./admin-operations.module.css";
import { useState } from "react";
import Link from "next/link";
import { SEO_PRIORITY_MAKES, filterSeoRemediationRows, type SeoHealthRow } from "@/lib/seo-health";
const issueLabels: Record<string, string> = {
  generic_product_name: "اسم منتج عام وغير وصفي",
  missing_arabic_name: "اسم عربي ناقص أو غير مترجم",
  missing_english_translation: "ترجمة إنجليزية ناقصة",
  demo_product: "منتج تجريبي — غير مؤهل للفهرسة",
  not_published: "المنتج غير منشور",
  missing_manufacturer: "الشركة المصنعة غير مسجلة — تمنع فهرسة المنتج",
  missing_mpn: "رقم القطعة ناقص",
  missing_photos: "بدون صور صالحة",
  invalid_image_reference: "مسار صورة غير صالح",
  missing_image_alt_ar: "النص البديل العربي للصورة ناقص",
  missing_image_alt_en: "النص البديل الإنجليزي للصورة ناقص",
  missing_arabic_description: "وصف عربي ناقص",
  missing_english_description: "وصف إنجليزي ناقص",
  unknown_compatibility: "توافق السيارات غير مؤكد",
  unknown_stock: "حالة المخزون غير مؤكدة",
  invalid_price: "السعر غير صالح",
  unknown_condition: "حالة القطعة غير مسجلة",
  unknown_origin: "بلد المنشأ غير مسجل",
  duplicate_title: "عنوان بحث مكرر",
  mpn_collision_review: "رقم قطعة مكرر يحتاج مراجعة",
};
const issueLabel = (issue: string) => issueLabels[issue] || issue.replaceAll("_", " ");

export function AdminSeoDashboard({ rows }: { rows: SeoHealthRow[] }) {
  const [q, setQ] = useState(""),
    [issue, setIssue] = useState(""),
    [priority, setPriority] = useState(""),
    [indexability, setIndexability] = useState("all"),
    [make, setMake] = useState("priority"),
    [page, setPage] = useState(1);
  const filtered = filterSeoRemediationRows(rows, {
    make, priority, issue, query: q, indexability,
  });
  const issues = [...new Set(rows.flatMap((r) => r.issues))].sort();
  const urgent = (r: SeoHealthRow) => ["missing_photos", "unknown_compatibility", "missing_mpn", "invalid_price"].filter((issue) => r.issues.includes(issue)).length;
  const ordered = [...filtered].sort((a, b) =>
    ({ P1: 0, P2: 1, P3: 2 })[a.priority] -
    ({ P1: 0, P2: 1, P3: 2 })[b.priority] ||
    urgent(b) - urgent(a) ||
    b.issues.length - a.issues.length,
  );
  const frequentIssues = issues.map((name) => ({ name, count: filtered.filter((r) => r.issues.includes(name)).length })).filter((i) => i.count).sort((a,b) => b.count - a.count);
  return (
    <section className={`panel stack ${styles.workspace}`} dir="rtl" lang="ar">
      <h2>مراجعة جودة SEO للمنتجات</h2>
      <p>
        شيفروليه وأوبل وبيجو وMG. اكتمال البيانات لا يعني ترتيب Google؛ التصنيف حسب التوافق والمخزون المسجل فقط.
      </p>
      <div className="admin-nav" dir="rtl">{SEO_PRIORITY_MAKES.map((brand) => <strong key={brand}>{brand.toUpperCase()}: {rows.filter((r) => r.priorityMakes.includes(brand)).length} منتج</strong>)}</div>
      <div className={`filters ${styles.formGrid}`}>
        <label>الماركة<select value={make} onChange={(e) => { setMake(e.target.value); setPage(1); }}><option value="priority">الماركات الأربع</option>{SEO_PRIORITY_MAKES.map((brand) => <option key={brand} value={brand}>{brand.toUpperCase()}</option>)}<option value="all">كل المنتجات</option><option value="unassigned">بدون ربط بأربع ماركات</option></select></label>
        <label>
          بحث بالاسم أو SKU أو رقم القطعة أو الشركة
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          المشكلة
          <select
            value={issue}
            onChange={(e) => {
              setIssue(e.target.value);
              setPage(1);
            }}
          >
            <option value="">كل المنتجات</option>
            {issues.map((v) => (
              <option key={v} value={v}>
                {issueLabel(v)}
              </option>
            ))}
          </select>
        </label>
        <label>أهلية الفهرسة<select value={indexability} onChange={(e) => { setIndexability(e.target.value); setPage(1); }}>
          <option value="all">كل الحالات</option>
          <option value="blocked_ar">مستبعد من الفهرسة بالعربي حسب بيانات المنتج</option>
          <option value="blocked_en">مستبعد من الفهرسة بالإنجليزي حسب بيانات المنتج</option>
          <option value="eligible_ar">مؤهل للفهرسة بالعربي حسب بيانات المنتج</option>
        </select></label>
        <label>
          أولوية الإصلاح
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
            <option value="">كل الأولويات</option>
            <option value="P1">P1 · مشاكل أساسية</option>
            <option value="P2">P2 · تحسينات المحتوى</option>
            <option value="P3">P3 · باقي المنتجات</option>
          </select>
        </label>
        <a
          className="button secondary"
          href={`/api/admin-seo-report?make=${encodeURIComponent(make)}&priority=${encodeURIComponent(priority || "all")}&issue=${encodeURIComponent(issue)}&q=${encodeURIComponent(q)}&indexability=${encodeURIComponent(indexability)}`}
        >
          تصدير المنتجات المطابقة للفلتر CSV
        </a>
        <Link className="button secondary" href="/admin?module=seo&view=duplicates">
          مراجعة مجموعات المنتجات المتكررة والطلبات
        </Link>
        <a className="button secondary"
          href="/api/admin/duplicate-product-review?format=csv"
          target="_blank" rel="noopener noreferrer">
          تصدير مقارنة المنتجات المتكررة من قاعدة البيانات CSV
        </a>
        <a className="button secondary" href="/api/admin/peugeot-seo-audit" target="_blank" rel="noopener noreferrer">
          تدقيق موديلات وتوافقات بيجو
        </a>
      </div>
      <p>
        {filtered.length} منتج مطابق ·{" "}
        {filtered.filter((r) => r.eligibleAr).length} مؤهل بالعربي ·{" "}
        {filtered.filter((r) => r.eligibleEn).length} مؤهل بالإنجليزي
      </p>
      <p dir="rtl" aria-live="polite">
        الأولويات في النتائج: P1 ({filtered.filter((r) => r.priority === "P1").length})
        {" · "}P2 ({filtered.filter((r) => r.priority === "P2").length})
        {" · "}P3 ({filtered.filter((r) => r.priority === "P3").length})
      </p>
      <details className={styles.details}><summary>أهم مشاكل الصور والمحتوى</summary><div className="admin-nav" dir="rtl" aria-label="ملخص مشاكل صور المنتجات">
        <strong>أسماء عامة تحتاج تعديل: {filtered.filter((r) => r.issues.includes("generic_product_name")).length}</strong>
        <strong>بدون صورة صالحة: {filtered.filter((r) => r.issues.includes("missing_photos")).length}</strong>
        <strong>مسار صورة غير صالح: {filtered.filter((r) => r.issues.includes("invalid_image_reference")).length}</strong>
        <strong>نص بديل عربي ناقص: {filtered.filter((r) => r.issues.includes("missing_image_alt_ar")).length}</strong>
        <strong>نص بديل إنجليزي ناقص: {filtered.filter((r) => r.issues.includes("missing_image_alt_en")).length}</strong>
      </div>
      <p dir="rtl">أكثر المشاكل: {frequentIssues.slice(0, 5).map(({name,count}) => `${issueLabel(name)} (${count})`).join(" · ") || "لا توجد"}</p></details>
      {ordered.slice((page - 1) * 25, page * 25).map((r) => (
        <article key={r.id} className={styles.seoRow}>
          <h3 className={styles.rowTitle}>
            <Link href={`/admin?module=products&id=${r.id}`}>
              {r.name} <small><bdi>{r.sku}</bdi></small>
            </Link>
          </h3>
          <p dir="rtl">الماركات المرتبطة: {r.priorityMakes.join(" · ") || "غير مرتبطة بالماركات الأربع"}</p>
          <p>
            {r.priority} · اكتمال {r.score}/100 · {r.status} · {r.photoCount} صورة ·
            آخر تحديث: {r.updatedAt || "غير معروف"}
          </p>
          <p>
            {r.issues.map((v) => issueLabel(v)).join(" · ") ||
              "لا توجد مشاكل بيانات مكتشفة"}
          </p>
          <details className={styles.details}>
            <summary>معاينة نتيجة البحث والتشخيص</summary>
            <p dir="rtl" lang="ar">
              {r.title}
            </p>
            <p dir="rtl" lang="ar">
              {r.description}
            </p>
            <p style={{ overflowWrap: "anywhere" }}>{r.canonical}</p>
            <p>
              أهلية الصفحة حسب بيانات المنتج: عربي {r.eligibleAr ? "مؤهل" : "غير مؤهل"} · إنجليزي{" "}
              {r.eligibleEn ? "مؤهل" : "غير مؤهل"}.
            <br />
            أسباب استبعاد العربي: {r.indexingBlockersAr.map(issueLabel).join(" · ") || "لا توجد عوائق في بيانات المنتج"}
            <br />
            أسباب استبعاد الإنجليزي: {r.indexingBlockersEn.map(issueLabel).join(" · ") || "لا توجد عوائق في بيانات المنتج"}
            <br />
            هذا فحص لبيانات المنتج فقط؛ حالة Google الفعلية تعتمد أيضًا على إعدادات النشر وHTTP headers وزحف Google.
            </p>
          </details>
          <div className="admin-nav">
            <Link href={`/admin?module=products&id=${r.id}&tab=photos`}>
              الصور
            </Link>
            <Link href={`/admin?module=products&id=${r.id}&tab=vehicles`}>
              السيارات والسنوات
            </Link>
            <Link href={`/admin?module=products&id=${r.id}`}>
              تفاصيل المنتج وSEO
            </Link>
          </div>
        </article>
      ))}
      <div className="admin-nav">
        <button
          className="button secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          السابق
        </button>
        <span>
          صفحة {page} / {Math.max(1, Math.ceil(filtered.length / 25))}
        </span>
        <button
          className="button secondary"
          disabled={page * 25 >= filtered.length}
          onClick={() => setPage(page + 1)}
        >
          التالي
        </button>
      </div>
    </section>
  );
}
