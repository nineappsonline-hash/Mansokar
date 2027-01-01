import styles from "./admin-operations.module.css";
import Link from "next/link";
import { service } from "@/lib/db";
export async function AdminCheckoutReadiness() {
  const db = service();
  const required = [
    { slug: "policies/terms", name: "الشروط والأحكام" },
    { slug: "policies/privacy", name: "الخصوصية" },
    { slug: "policies/returns", name: "الاسترجاع والاستبدال" },
  ];
  const { data, error } = await db
    .from("cms_pages")
    .select("slug,published")
    .in(
      "slug",
      required.map((p) => p.slug),
    );
  if (error) throw error;
  const missing = required.filter(
    (p) => !data.some((row) => row.slug === p.slug && row.published),
  );
  return (
    <section
      className={`panel stack ${missing.length ? "checkout-readiness-warning" : "checkout-readiness-ready"}`}
      aria-label="جاهزية إتمام الطلب"
    >
      <h2>
        {missing.length
          ? "إتمام الطلب متوقف: سياسات غير منشورة"
          : "سياسات إتمام الطلب منشورة"}
      </h2>
      <p>
        {missing.length
          ? "يلزم نشر السياسات الثلاث قبل إتاحة الدفع. راجع المحتوى ثم انشره."
          : "يمكن للعملاء استخدام طرق الدفع المفعلة."}
      </p>
      <div className={styles.metrics}>
        {required.map((p) => {
          const record = data.find((row) => row.slug === p.slug);
          return (
            <Link
              key={p.slug}
              className={styles.metric}
              href={`/admin?module=cms&id=${encodeURIComponent(p.slug)}`}
            >
              <strong>{p.name}</strong>
              <span>
                {record?.published
                  ? "منشورة"
                  : record
                    ? "مسودة · مراجعة ونشر"
                    : "غير موجودة · إنشاء"}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
