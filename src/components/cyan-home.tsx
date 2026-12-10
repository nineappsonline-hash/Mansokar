import "./mopc-home-2026.css";
import { Suspense } from "react";
import { firstProductImages } from "@/lib/db";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CarFront, Search, ShieldCheck, Truck, Headset, CreditCard } from "lucide-react";
import type { Locale, Product, Text, Vehicle } from "@/lib/catalog";
import { ProductCard } from "./product-card";
import { BenefitsBanner, PaymentBanner } from "./storefront-banners";
import { HomeVehicleFinder } from "./home-vehicle-finder";
import { HeroSlideshow, type HeroSlide } from "./hero-slideshow";

export function CyanHome({
  locale,
  brands,
  models,
  products,
  offers,
  categories,
  vehicle,
  fitments,
  slides,
  cardPayments,
  heroTitle,
  heroIntro,
  intervalSeconds,
  autoplay,
  campaigns,
}: {
  locale: Locale;
  brands: {
    slug: string;
    name: string;
    ar: string;
    photo?: string;
    logo?: string;
  }[];
  models: {
    id: string;
    brand: string;
    slug: string;
    name: Text;
    years: number[];
  }[];
  products: Product[];
  offers: Product[];
  categories: { slug: string; name: Text; image?: string }[];
  vehicle?: Vehicle;
  fitments: Record<string, boolean>;
  slides: HeroSlide[];
  cardPayments: boolean;
  heroTitle?: string;
  heroIntro?: string;
  intervalSeconds?: number;
  autoplay?: boolean;
  campaigns?: React.ReactNode;
}) {
  const ar = locale === "ar";
  // Lead with the four SEO priority makes. Other existing makes remain accessible.
  const order = ["chevrolet", "opel", "peugeot", "mg", "citroen"];
  const photoMakes = new Set(["chevrolet", "opel", "mg", "peugeot", "citroen"]);
  const logoMakes = new Set(["chevrolet", "opel", "mg", "peugeot", "citroen"]);
  const orderedBrands = [...brands].sort(
    (a, b) =>
      (order.includes(a.slug) ? order.indexOf(a.slug) : 99) -
      (order.includes(b.slug) ? order.indexOf(b.slug) : 99),
  );
  return (
    <div className="cyan-home">
      <section className="cyan-hero">
        <HeroSlideshow
          slides={slides}
          locale={locale}
          intervalSeconds={intervalSeconds}
          autoplay={autoplay}
        >
          <div className="shell cyan-hero-content">
            <div className="cyan-hero-copy">
              <span className="premium-hero-eyebrow">MOPC — AUTO PARTS</span>
              <h1>
                {heroTitle?.trim() ? (
                  heroTitle
                    .split("\n")
                    .map((line, i) =>
                      i === 0 ? (
                        <span key={i}>{line}</span>
                      ) : (
                        <em key={i}>{line}</em>
                      ),
                    )
                ) : (
                  <>
                    <span>{ar ? "القطعة الصح." : "The right part."}</span>
                    <em>{ar ? "من أول مرة." : "From the first time."}</em>
                  </>
                )}
              </h1>
              <p className="premium-hero-subtitle">{ar
                ? "شيفروليه · أوبل · بيجو · MG"
                : "CHEVROLET · OPEL · PEUGEOT · MG"}</p>
              <p className="premium-hero-description">
                {heroIntro?.trim() || (ar
                  ? "قطع غيار مناسبة لعربيتك، بتفاصيل واضحة وتجربة شراء أسهل."
                  : "Choose compatible parts with clear details and a simpler shopping experience.")}
              </p>
              <div className="cyan-hero-actions">
                <a className="button cyan-hero-primary" href="#vehicle-finder">
                  {ar ? "اختار عربيتك" : "Find your car"} <CarFront size={20} />
                </a>
                <Link
                  className="cyan-hero-secondary"
                  href={`/${locale}/catalog`}
                >
                  {ar ? "ابحث عن قطعة غيار" : "Search parts"}{" "}
                  <Search size={19} />
                </Link>
              </div>
            </div>
            <div id="vehicle-finder" className="cyan-finder-region">
              <HomeVehicleFinder
                locale={locale}
                brands={brands.map((brand) => ({
                  slug: brand.slug,
                  label: ar ? brand.ar : brand.name,
                }))}
                models={models.map((model) => ({
                  brand: model.brand,
                  slug: model.slug,
                  label: model.name[locale],
                  years: model.years,
                }))}
              />
            </div>
          </div>
        </HeroSlideshow>
      </section>
      <Suspense fallback={<FeaturedProductsSkeleton locale={locale} />}>
        <FeaturedProducts
          locale={locale}
          products={products}
          brands={brands}
          models={models}
          vehicle={vehicle}
          fitments={fitments}
        />
      </Suspense>
      <section className="shell shopcart-categories" aria-labelledby="shopcart-categories-title">
        <header className="shopcart-section-heading">
          <h2 id="shopcart-categories-title">{ar ? "الأقسام الأكثر طلبًا" : "Popular Categories"}</h2>
          <p>{ar ? "اختار نوع القطعة اللي محتاجها لعربيتك" : "Explore car parts by category"}</p>
          <Link href={`/${locale}/catalog`}>{ar ? "تصفح كل الأقسام" : "Browse all categories"} <ArrowUpRight size={17} /></Link>
        </header>
        <div className="shopcart-categories-panel">
          <div className="shopcart-categories-grid">
            {categories.filter((category) => category.slug !== "parts" && category.slug !== "spare-parts").slice(0, 12).map((category) => (
              <Link key={category.slug} href={`/${locale}/categories/${category.slug}`} className="shopcart-category-card">
                <span className="shopcart-category-image">
                  {category.image ? (
                    <img src={category.image} alt="" loading="lazy" decoding="async" />
                  ) : <CarFront size={42} aria-hidden="true" />}
                </span>
                <strong>{category.name[locale]}</strong>
                <span className="shopcart-category-link">{ar ? "تصفح القسم" : "Explore"} <ArrowUpRight size={15}/></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="shell cyan-brands" id="brands">
        <span className="premium-section-eyebrow">FIND YOUR VEHICLE</span>
        <h2 className="cyan-section-title">
          {ar ? "تصفح حسب الماركة" : "Shop by car make"}
        </h2>
        <div className="cyan-brand-grid">
          {orderedBrands.map((b, index) => (
            <Link
              className={`cyan-brand-tile cyan-brand-${b.slug}`}
              href={`/${locale}/brands/${b.slug}`}
              prefetch={false}
              key={b.slug}
            >
              <Image
                src={
                  b.photo ||
                  (photoMakes.has(b.slug)
                    ? `/images/cyan/${b.slug}.webp`
                    : "/images/cyan/hero-blue.webp")
                }
                alt=""
                fill
                // Two-column mobile grid; only the final tile spans both columns.
                sizes={index === orderedBrands.length - 1
                  ? "(max-width:640px) 100vw, (max-width:1180px) 33vw, 20vw"
                  : "(max-width:640px) 50vw, (max-width:1180px) 33vw, 20vw"}
              />
              <span className="cyan-brand-logo">
                {b.logo || logoMakes.has(b.slug) ? (
                  <Image
                    src={
                      b.logo ||
                      (b.slug === "chevrolet"
                        ? "/images/brands/chevrolet.png"
                        : b.slug === "citroen"
                          ? "/images/brands/citroen-2022.svg"
                          : `/images/brands/${b.slug}.svg`)
                    }
                    alt={b.name}
                    width={160}
                    height={72}
                    sizes="(max-width:640px) 120px, 160px"
                    loading="lazy"
                    // The uploaded merchant logo may use an unconfigured host.
                    unoptimized={Boolean(b.logo)}
                  />
                ) : (
                  <CarFront size={48} aria-hidden="true" />
                )}
                <b>{b.name.toUpperCase()}</b>
              </span>
              <span className="cyan-brand-cta">
                {ar ? "تصفح القطع" : "Shop parts"}
                <ArrowUpRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      {campaigns}
      <section className="shell shopcart-features" aria-labelledby="shopcart-features-title">
        <header className="shopcart-section-heading">
          <h2 id="shopcart-features-title">{ar ? "ليه تختار MOPC؟" : "Why Shop With MOPC?"}</h2>
          <p>{ar ? "تجربة تسوق منظمة وواضحة من أول اختيار القطعة لحد الطلب" : "An easy way to find the right spare parts"}</p>
        </header>
        <div className="shopcart-features-grid">
          {[
            {icon: ShieldCheck, ar: "توافق واضح", en: "Clear compatibility", detailAr: "اعرف الماركة والموديل والسنين المناسبة لكل قطعة", detailEn: "Review models and years before ordering"},
            {icon: Truck, ar: "تفاصيل الشحن", en: "Shipping information", detailAr: "راجع تفاصيل التوصيل قبل تأكيد طلبك", detailEn: "Review delivery details at checkout"},
            {icon: CreditCard, ar: "طرق دفع متعددة", en: "Flexible payment options", detailAr: "اختار من وسائل الدفع المتاحة عند إتمام الطلب", detailEn: "Choose from available checkout payment methods"},
            {icon: Headset, ar: "مساعدة في اختيار القطعة", en: "Parts assistance", detailAr: "ابعت بيانات عربيتك لو محتاج مساعدة", detailEn: "Ask for help finding a matching part"},
          ].map((feature) => (
            <div className="shopcart-feature-card" key={feature.en}>
              <span className="shopcart-feature-icon"><feature.icon size={31} strokeWidth={1.8} /></span>
              <h3>{ar ? feature.ar : feature.en}</h3>
              <p>{ar ? feature.detailAr : feature.detailEn}</p>
            </div>
          ))}
        </div>
      </section>
      <BenefitsBanner locale={locale} cardPayments={cardPayments} />
      <Suspense fallback={<OffersSkeleton locale={locale} />}>
        <DiscountedProducts locale={locale} products={offers} brands={brands} models={models} vehicle={vehicle} fitments={fitments} />
      </Suspense>
      {cardPayments && <PaymentBanner locale={locale} />}
      <section
        className="shell showroom-request"
        aria-labelledby="request-heading"
      >
        <div className="showroom-request-art" aria-hidden="true">
          <Search size={64} strokeWidth={1} />
        </div>
        <div>
          <span className="showroom-eyebrow">
            {ar ? "مساعدة في اختيار القطعة" : "Expert assistance"}
          </span>
          <h2 id="request-heading">
            {ar
              ? "مش لاقي القطعة اللي محتاجها؟"
              : "Looking for a specific part?"}
          </h2>
          <p>
            {ar
              ? "ابعت بيانات عربيتك ورقم القطعة أو صورتها، وهنساعدك تلاقي الاختيار المناسب."
              : "Send your vehicle details and a part number or photo. We’ll help you find the right option."}
          </p>
        </div>
        <Link
          href={`/${locale}/request-part`}
          className="button showroom-request-button"
        >
          {ar ? "اطلب مساعدة" : "Find my part"}
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

/**
 * Product thumbnail lookup is independent of the visible hero. Keeping it
 * inside its own Suspense boundary lets React stream the hero + vehicle
 * selector before the below-fold product-media query completes.
 */
async function FeaturedProducts({
  locale, products, brands, models, vehicle, fitments,
}: {
  locale: Locale;
  products: Product[];
  brands: {slug:string;name:string;ar:string;photo?:string;logo?:string}[];
  models: {id:string;brand:string;slug:string;name:Text;years:number[]}[];
  vehicle?: Vehicle;
  fitments: Record<string, boolean>;
}) {
  const covers = await firstProductImages(products.map((product) => product.id)).catch(
    () => ({} as Awaited<ReturnType<typeof firstProductImages>>),
  );
  const candidates = products.map((product) => ({product, media: covers[product.id]}));
  const featured = [...candidates.filter((p) => p.media), ...candidates.filter((p) => !p.media)].slice(0, 4);
  const ar = locale === "ar";
  return (
    <section className="cyan-featured shell">
      <div className="section-heading">
        <h2 className="cyan-section-title">{ar ? "منتجات مميزة" : "Featured products"}</h2>
        <Link className="cyan-all-products" href={`/${locale}/catalog`}>
          {ar ? "عرض كل المنتجات" : "View all products"} <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="product-grid">
        {featured.map(({product:p,media}) => (
          <ProductCard
            key={p.id} product={p} carCatalog={{brands,models}} cover={media}
            mediaResolved locale={locale} vehicle={vehicle} confirmed={fitments[p.id]}
          />
        ))}
      </div>
    </section>
  );
}

function FeaturedProductsSkeleton({locale}: {locale: Locale}) {
  return (
    <section className="cyan-featured shell" aria-busy="true">
      <div className="section-heading">
        <h2 className="cyan-section-title">{locale === "ar" ? "منتجات مميزة" : "Featured products"}</h2>
      </div>
      <div className="product-grid" style={{minHeight:300}} />
    </section>
  );
}

/** Only genuine, published, orderable markdowns are advertised. */
async function DiscountedProducts({
  locale, products, brands, models, vehicle, fitments,
}: {
  locale: Locale;
  products: Product[];
  brands: {slug:string;name:string;ar:string;photo?:string;logo?:string}[];
  models: {id:string;brand:string;slug:string;name:Text;years:number[]}[];
  vehicle?: Vehicle;
  fitments: Record<string, boolean>;
}) {
  const eligible = products.filter(p =>
    !p.demo && p.status === "published" && p.orderable &&
    p.sale !== null && Number.isFinite(p.sale) && p.sale >= 0 &&
    Number.isFinite(p.price) && p.price > p.sale &&
    (!vehicle || fitments[p.id] === true)
  ).slice(0, 4);
  const covers = await firstProductImages(eligible.map(p => p.id)).catch(
    () => ({} as Awaited<ReturnType<typeof firstProductImages>>)
  );
  const ar = locale === "ar";
  return (
    <section className="shell mopc-offers" dir={ar ? "rtl" : "ltr"} aria-labelledby="mopc-offers-title">
      <div className="section-heading">
        <div>
          <span className="mopc-offers-kicker">{ar ? "وفر في قطع غيار عربيتك" : "Save on car parts"}</span>
          <h2 className="cyan-section-title" id="mopc-offers-title">
            {ar ? "منتجات عليها خصومات" : "Special offers"}
          </h2>
        </div>
        <Link className="cyan-all-products" href={`/${locale}/catalog?offers=true`}>
          {ar ? "شوف كل الخصومات" : "View all offers"} <ArrowUpRight size={18} />
        </Link>
      </div>
      {eligible.length === 0 ? (
        <div className="mopc-offers-empty" role="status">
          <p>{ar ? "مفيش منتجات عليها خصومات حاليًا. تابع القسم ده للعروض الجديدة." : "There are no discounted products right now. Check back for new offers."}</p>
          <Link href={`/${locale}/catalog`} className="mopc-offers-browse">
            {ar ? "تصفح كل المنتجات" : "Browse all products"} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      ) : <div className="product-grid">
        {eligible.map(p => (
          <ProductCard
            key={p.id} product={p} carCatalog={{brands,models}} cover={covers[p.id]}
            mediaResolved locale={locale} vehicle={vehicle} confirmed={fitments[p.id]}
          />
        ))}
      </div>}
    </section>
  );
}
function OffersSkeleton({locale}: {locale:Locale}) {
  return <section className="shell mopc-offers" dir={locale === "ar" ? "rtl" : "ltr"} aria-busy="true">
    <h2 className="cyan-section-title">{locale === "ar" ? "منتجات عليها خصومات" : "Special offers"}</h2>
    <div className="product-grid" style={{minHeight:220}} />
  </section>;
}
