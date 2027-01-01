import { FitmentExamples } from "@/components/fitment-examples";
import { siteOrigin } from "@/lib/site-url";
import Link from "next/link";
import { money, type Locale } from "@/lib/catalog";
import { buyingGuides } from "@/lib/buying-guides";
import { catalog, searchCatalog, vehicleCatalog } from "@/lib/db";
import { unstable_cache } from "next/cache";
import { eligibleProduct, verifiedAvailability, merchantPriceReady } from "@/lib/seo-policy";
import { publicProduct } from "@/lib/public-product";
import { readApplications } from "@/lib/product-applications";
import { guideMake, guideTargetModelSlugs, guideVerifiedProductIds } from "@/lib/guide-related-links";
// Guides show at most four SKU links and eight model links. Avoid scanning
// the complete inventory on every article request; refresh published candidates
// regularly so links remain representative of the live catalog.
const guideModelCandidates = unstable_cache(
  async (make: string, model: string) => (await searchCatalog({ make, model, size: 24 })).products,
  ["mopc-public-guide-model-candidates-v1"],
  { revalidate: 120 },
);
const guideCategoryCandidates = unstable_cache(
  async (category: string) => (await searchCatalog({ category, size: 24 })).products,
  ["mopc-public-guide-category-candidates-v1"],
  { revalidate: 120 },
);
const guideProductCandidates = unstable_cache(
  async () => catalog({ limit: 96 }),
  ["mopc-public-guide-candidates-v1"],
  { revalidate: 120, tags: ["mopc-public-guide-candidates"] },
);
export async function BuyingGuide({
  guide,
  locale,
}: {
  guide: (typeof buyingGuides)[number];
  locale: Locale;
}) {
  const focusedMake = guideMake(guide.slug);
  const targetModelSlugs = guideTargetModelSlugs(guide.slug);
  const { models, brands } = await vehicleCatalog();
  const products = focusedMake && targetModelSlugs
    ? [...new Map((await Promise.all(
        models.filter(m => m.brand === focusedMake && targetModelSlugs.has(m.slug))
          .map(m => guideModelCandidates(m.brand, m.slug).catch(() => []))
      )).flat().map(p => [p.id, p])).values()]
    : await guideProductCandidates();
  const eligible = products.filter((p) => eligibleProduct(p, locale));
  // Live examples, not a service quote or assumed interchangeable parts.
  const maintenanceExamples = guide.slug === "calculate-car-service-cost-egypt"
    ? (await Promise.all(["filters", "oils-fluids"].map(category =>
        guideCategoryCandidates(category).catch(() => [])
      ))).map(rows => rows.find(p => eligibleProduct(p, locale) && p.orderable &&
        verifiedAvailability(p) === "https://schema.org/InStock" && merchantPriceReady(p)))
        .filter((part): part is NonNullable<typeof part> => Boolean(part))
    : [];
  // Numeric vehicle model names and model-wide applications are valid.
  // Never infer compatibility from a marketing title.
  const verifiedIds = focusedMake
    ? guideVerifiedProductIds(eligible, models, focusedMake, targetModelSlugs)
    : undefined;
  const linkedProducts = focusedMake
    ? eligible.filter((p) => verifiedIds?.has(p.id))
    : eligible;
  const modelIdsWithApplications = new Set(
    linkedProducts.flatMap((p) =>
      readApplications(p.specs).map((application) => application.model_id),
    ),
  );
  const related = models.filter((model) =>
    modelIdsWithApplications.has(model.id) &&
    (!focusedMake || model.brand === focusedMake) &&
    (!targetModelSlugs || targetModelSlugs.has(model.slug)),
  );
  // Editorial model navigation must not depend on the first 96 product
  // candidates. These are links to registered model pages, NOT assertions
  // that a given product fits the model. Product links remain fitment-gated.
  const guideModels = targetModelSlugs && focusedMake
    ? models.filter((model) =>
        model.brand === focusedMake && targetModelSlugs.has(model.slug),
      )
    : related;
  return (
    <article className="shell section narrow stack">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: guide.title[locale],
            author: {
              "@type": "Organization",
              "@id": siteOrigin() + "/#organization",
              name: "MOPC",
            },
            publisher: { "@id": siteOrigin() + "/#organization" },
            description: guide.description[locale],
            inLanguage: locale === "ar" ? "ar-EG" : "en-EG",
            mainEntityOfPage: new URL(
              `/${locale}/guides/${guide.slug}`,
              siteOrigin(),
            ).href,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Link href={`/${locale}/guides`}>
        {locale === "ar" ? "أدلة شراء قطع الغيار" : "Spare-parts buying guides"}{" "}
        ↗
      </Link>
      <h1>{guide.title[locale]}</h1>
      <p className="lead">{guide.description[locale]}</p>
      {guide.sections.map((section, i) => (
        <section key={i} className="stack">
          <h2>{section.heading[locale]}</h2>
          <p className="prose">{section.body[locale]}</p>
        </section>
      ))}
      {guide.slug === "genuine-parts-and-warranty" && (
        <nav
          className="admin-nav"
          aria-label={
            locale === "ar" ? "السياسات المرتبطة" : "Related policies"
          }
        >
          <Link href={`/${locale}/policies/warranty`}>
            {locale === "ar" ? "سياسة الضمان" : "Warranty policy"}
          </Link>
          <Link href={`/${locale}/policies/returns`}>
            {locale === "ar" ? "الاسترجاع والاستبدال" : "Returns and exchanges"}
          </Link>
          <Link href={`/${locale}/guides/check-part-compatibility`}>
            {locale === "ar" ? "دليل التوافق" : "Fitment guide"}
          </Link>
        </nav>
      )}
      {guide.slug === "calculate-car-service-cost-egypt" ? (
        <section className="stack">
          {maintenanceExamples.length > 0 && <>
            <h2>{locale === "ar" ? "أمثلة أسعار من الكتالوج الحالي" : "Current catalog price examples"}</h2>
            <p>{locale === "ar" ? "كل سعر لقطعة منفردة، مش عرض صيانة لعربية بعينها. المصنعية والشحن مش داخلين في الأسعار دي. اتأكد من التوافق قبل اختيار القطع." : "Each price is for an individual item, not a service quote for a particular vehicle. Labour and delivery are excluded. Confirm fitment before choosing parts."}</p>
            <ul>{maintenanceExamples.map(raw => {
              const p = publicProduct(raw);
              return <li key={p.id}><Link href={`/${locale}/products/${p.slug}`}>{p.name[locale]} · {p.manufacturer} · {p.partNumber} · {money(p.sale ?? p.price, locale)}</Link></li>;
            })}</ul>
          </>}
          <nav className="admin-nav">
          <Link href={`/${locale}/categories/filters`}>{locale === "ar" ? "أسعار الفلاتر" : "Filter prices"}</Link>
          <Link href={`/${locale}/categories/oils-fluids`}>{locale === "ar" ? "أسعار الزيوت والسوائل" : "Oil and fluid prices"}</Link>
          </nav>
        </section>
      ) : guide.slug === "choose-brake-pads" ? (
        <FitmentExamples locale={locale} model="astra-j" current={`guides/${guide.slug}`} />
      ) : (
      <section className="stack">
        <h2>
          {locale === "ar"
            ? "ابدأ بالموديل أو رقم القطعة المسجل"
            : "Start with a saved model or recorded part number"}
        </h2>
        <p>
          {locale === "ar"
            ? "الروابط التالية من الكتالوج الحالي. وجود القطعة في الكتالوج لا يؤكد المخزون أو التوافق مع كل محرك؛ راجع البيانات قبل الطلب."
            : "These links come from the current catalog. A listing does not confirm stock or compatibility with every engine; check the details before ordering."}
        </p>
        <nav
          className="admin-nav"
          aria-label={locale === "ar" ? "موديلات مسجلة" : "Saved models"}
        >
          {focusedMake && brands.some(b => b.slug === focusedMake) && (
            <Link href={`/${locale}/brands/${focusedMake}`}>{locale === "ar" ? `كل موديلات ${brands.find(b => b.slug === focusedMake)?.ar}` : `All ${brands.find(b => b.slug === focusedMake)?.name} models`}</Link>
          )}
          {guideModels.slice(0, 8).map((m) => (
            <Link key={m.id} href={`/${locale}/brands/${m.brand}/${m.slug}`}>
              {brands.find((b) => b.slug === m.brand)?.name} {m.name[locale]}
            </Link>
          ))}
        </nav>
        <nav
          className="admin-nav"
          aria-label={
            locale === "ar" ? "أرقام قطع مسجلة" : "Recorded part numbers"
          }
        >
          {linkedProducts.slice(0, 4).map((raw) => {
            const p = publicProduct(raw);
            return (
              <Link key={p.id} href={`/${locale}/products/${p.slug}`}>
                {p.name[locale]} · {p.manufacturer} · {p.partNumber}{p.orderable && merchantPriceReady(p) ? ` · ${money(p.sale ?? p.price, locale)}` : ""}
              </Link>
            );
          })}
        </nav>
        {focusedMake && linkedProducts.length === 0 && (
          <p role="status">
            {locale === "ar"
              ? "العينة الحالية ما فيهاش روابط منتجات مؤكدة للموديلات دي. تقدر تتصفح صفحة الموديل، أو تبعت بيانات عربيتك ورقم القطعة للمراجعة قبل الطلب."
              : "The current product sample has no verified item links for these models. Browse the model page or send your vehicle details and part reference for a compatibility review."}
            {" "}
            <Link href={`/${locale}/request-part`}>
              {locale === "ar" ? "اطلب مراجعة القطعة" : "Request a part review"}
            </Link>
          </p>
        )}
      </section>
      )}
      {guide.slug === "check-part-compatibility" && (
        <FitmentExamples locale={locale} model="mokka" current={`guides/${guide.slug}`} />
      )}
      <nav
        className="stack"
        aria-label={
          locale === "ar" ? "خطوات الشراء والمساعدة" : "Shopping and help"
        }
      >
        <Link href={`/${locale}/catalog`}>
          {locale === "ar" ? "تصفح القطع والأسعار" : "Browse parts and prices"}{" "}
          ↗
        </Link>
        <Link href={`/${locale}/request-part`}>
          {locale === "ar"
            ? "اطلب مساعدة لتحديد القطعة"
            : "Request help identifying a part"}{" "}
          ↗
        </Link>
        <Link href={`/${locale}/installments`}>
          {locale === "ar"
            ? "دليل الكروت والتقسيط"
            : "Cards and installments guide"}{" "}
          ↗
        </Link>
        {buyingGuides
          .filter((g) => g.slug !== guide.slug)
          .map((g) => (
            <Link key={g.slug} href={`/${locale}/guides/${g.slug}`}>
              {g.title[locale]} ↗
            </Link>
          ))}
      </nav>
    </article>
  );
}
