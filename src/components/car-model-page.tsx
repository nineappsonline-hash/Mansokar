import { siteOrigin } from "@/lib/site-url";
import { brandModelListSchema } from "@/lib/brand-model-schema";
import { brandModelBuyingNotes } from "@/lib/vehicle-coverage";
import { buyingGuides } from "@/lib/buying-guides";
import { guideMake } from "@/lib/guide-related-links";
import type { BrandModelCategoryLink } from "@/lib/brand-model-category-links";
import Image from "next/image";
import Link from "next/link";
import { CarFront } from "lucide-react";
import type { Locale, Text } from "@/lib/catalog";
import { ModelYearCards } from "./model-year-cards";
import styles from "./car-model-page.module.css";

export function CarModelPage({
  locale,
  brand,
  models,
  catalogLinks = [],
  query,
  sort,
  logo,
}: {
  locale: Locale;
  brand: { slug: string; name: string; ar: string };
  models: { slug: string; name: Text; photo?: string; years: number[]; publishedProductCount?: number }[];
  catalogLinks?: BrandModelCategoryLink[];
  query?: string;
  sort?: string;
  logo?: string;
}) {
  const ar = locale === "ar";
  const buyingNotes = brandModelBuyingNotes(brand.slug, models);
  // Existing editorial guides, never generated/empty guide destinations.
  const coreGuideSlugs = new Set([
    "check-part-compatibility",
    "oem-and-manufacturer-part-numbers",
    "identify-vehicle-configuration",
  ]);
  const coreGuides = buyingGuides.filter((guide) => coreGuideSlugs.has(guide.slug));
  const known = ["opel", "mg", "chevrolet", "peugeot", "citroen"].includes(
    brand.slug,
  );
  const brandLogo =
    logo ||
    (known
      ? brand.slug === "chevrolet"
        ? "/images/brands/chevrolet.png"
        : brand.slug === "citroen"
          ? "/images/brands/citroen-2022.svg"
          : `/images/brands/${brand.slug}.svg`
      : undefined);
  return (
    <div className={`vehicle-showcase ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { name: ar ? "الرئيسية" : "Home", path: `/${locale}` },
              {
                name: ar ? "الماركات" : "Car makes",
                path: `/${locale}/#brands`,
              },
              {
                name: ar ? brand.ar : brand.name,
                path: `/${locale}/brands/${brand.slug}`,
              },
            ].map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              item: new URL(c.path, siteOrigin()).href,
            })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      {models.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(brandModelListSchema({
              locale,
              make: brand,
              models,
              origin: siteOrigin(),
            })).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <section className={styles.hero}>
        <Image
          src={
            known
              ? `/images/vehicles/showcase/banner-${brand.slug}.webp`
              : "/images/cyan/hero-blue.webp"
          }
          alt=""
          fill
          priority
          sizes="100vw"
          className={styles.heroImage}
        />
        <div className={`shell ${styles.heroInner}`}>
          <div className={styles.emblem}>
            {brandLogo ? (
              <img src={brandLogo} alt={brand.name} />
            ) : (
              <CarFront size={80} />
            )}
            <span>{brand.name.toUpperCase()}</span>
          </div>
          <div className={styles.heroCopy}>
            <nav
              aria-label={ar ? "مسار الصفحة" : "Breadcrumb"}
              className={styles.breadcrumb}
            >
              <Link href={`/${locale}`}>{ar ? "الرئيسية" : "Home"}</Link>
              <span aria-hidden="true">‹</span>
              <Link href={`/${locale}/#brands`}>
                {ar ? "الماركات" : "Car makes"}
              </Link>
              <span aria-hidden="true">‹</span>
              <span aria-current="page">{ar ? brand.ar : brand.name}</span>
            </nav>
            <h1>
              {ar ? `قطع غيار ${brand.ar} حسب الموديل` : `${brand.name} spare parts by model`}
            </h1>
            <p>
              {ar
                ? "اختار موديل عربيتك وسنة الصنع لعرض قطع الغيار المناسبة."
                : "Choose your model and year to find the right spare parts."}
            </p>
          </div>
        </div>
      </section>
      <div className={`shell ${styles.content}`}>
        <ModelYearCards
          locale={locale}
          brand={brand}
          models={models}
          initialQuery={query}
          initialSort={sort}
        />
        {catalogLinks.some((model) => model.categories.length > 0) && (
          <section className="panel stack" aria-labelledby="brand-model-catalog-links">
            <h2 id="brand-model-catalog-links">
              {ar
                ? `تصفح قطع غيار ${brand.ar} حسب الموديل ونوع القطعة`
                : `Browse ${brand.name} spare parts by model and category`}
            </h2>
            <p>
              {ar
                ? "الروابط دي من المنتجات المنشورة والمسجلة للموديل في الكتالوج. اختار القسم، وبعدها طابق رقم القطعة وسنة الصنع والموتور قبل الطلب."
                : "These categories have products recorded for each model in the live catalog. Check the exact part number, model year and engine before buying."}
            </p>
            {catalogLinks.filter((model) => model.categories.length > 0).map((model) => (
              <div key={model.modelSlug} className="stack">
                <h3>
                  <Link href={`/${locale}/brands/${brand.slug}/${model.modelSlug}`}>
                    {ar ? brand.ar : brand.name} {model.modelName[locale]}
                  </Link>
                </h3>
                <nav className="admin-nav" aria-label={ar
                  ? `فئات قطع غيار ${model.modelName.ar}`
                  : `${model.modelName.en} spare part categories`}>
                  {model.categories.map((category) => (
                    <Link key={category.href} href={category.href}>
                      {category.name[locale]} ({category.count.toLocaleString(ar ? "ar-EG" : "en-US")})
                    </Link>
                  ))}
                </nav>
              </div>
            ))}
            <small>
              {ar
                ? "الأعداد لقطع غيار منشورة ومسجلة للموديل، مش إثبات توافق مع كل موتور أو فئة."
                : "Counts reflect published model-linked items, not guaranteed compatibility with every engine or trim."}
            </small>
          </section>
        )}
        {buyingGuides.some((guide) => guideMake(guide.slug) === brand.slug) && (
          <section className="panel stack" aria-labelledby="brand-related-guides">
            <h2 id="brand-related-guides">
              {ar ? `أدلة اختيار قطع غيار ${brand.ar}` : `${brand.name} spare-parts guides`}
            </h2>
            <p>
              {ar
                ? "راجع دليل اختيار القطعة قبل الشراء، خصوصًا اختلاف الأجيال والموتور وأرقام القطع."
                : "Check model generations, engines and part numbers before buying."}
            </p>
            <nav className="admin-nav" aria-label={ar ? "أدلة مرتبطة بالماركة" : "Make-specific guides"}>
              {buyingGuides.filter((guide) => guideMake(guide.slug) === brand.slug).map((guide) => (
                <Link href={`/${locale}/guides/${guide.slug}`} key={guide.slug}>
                  {guide.title[locale]}
                </Link>
              ))}
            </nav>
          </section>
        )}
        {coreGuides.length > 0 && (
          <section className="panel stack" aria-labelledby="brand-general-buying-guides">
            <h2 id="brand-general-buying-guides">
              {ar ? `أدلة شراء قطع غيار ${brand.ar}` : `${brand.name} spare-parts buying guides`}
            </h2>
            <p>
              {ar
                ? "ابدأ بدليل التوافق ورقم القطعة وبيانات العربية. الأدلة دي عامة، ومش شهادة إن قطعة معينة تناسب كل موديلات الماركة."
                : "Start with fitment, manufacturer reference numbers and vehicle configuration. These general guides do not guarantee fitment for every model."}
            </p>
            <nav className="admin-nav" aria-label={ar ? "أدلة اختيار ومطابقة قطع الغيار" : "Part selection and fitment guides"}>
              {coreGuides.map((guide) => (
                <Link key={guide.slug} href={`/${locale}/guides/${guide.slug}`}>
                  {guide.title[locale]}
                </Link>
              ))}
            </nav>
          </section>
        )}
        {buyingNotes.length > 0 && (
          <section className="panel stack" aria-labelledby="model-buying-notes-heading">
            <h2 id="model-buying-notes-heading">
              {ar
                ? `إرشادات اختيار قطع غيار ${brand.ar} حسب الموديل`
                : `Choosing ${brand.name} parts by model`}
            </h2>
            <p>
              {ar
                ? "ملاحظات خاصة بكل موديل مسجل في كتالوجنا. راجع رقم القطعة وسنة الصنع ومواصفات العربية قبل الشراء؛ الاسم وحده مش دليل على التوافق."
                : "Model-specific guidance for registered cars. Verify the part number, model year and vehicle specifications before ordering; the model name alone does not prove fitment."}
            </p>
            <ul>
              {buyingNotes.map((model) => (
                <li key={model.slug}>
                  <Link href={`/${locale}/brands/${brand.slug}/${model.slug}`}>
                    {ar ? brand.ar : brand.name} {model.name[locale]}
                  </Link>
                  <p>{model.note[locale]}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
