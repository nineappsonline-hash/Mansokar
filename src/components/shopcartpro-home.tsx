import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { firstProductImages } from "@/lib/db";
import { type Locale, type Product, type Text, type Vehicle } from "@/lib/catalog";
import { HomeVehicleFinder } from "./home-vehicle-finder";
import { ArrowUpRight, CarFront, Headset, ShieldCheck, ShoppingBag, Truck, Wallet, Zap } from "lucide-react";
import styles from "./shopcartpro-home.module.css";
import { ShopCartProCatalogCard } from "./shopcartpro-catalog-card";
import listingStyles from "./shopcartpro-catalog-card.module.css";

/** Native ShopCartPro layout, adapted to MOPC inventory and checkout.
 * No dependency on Sanity, Clerk or Stripe and no legacy global CSS overrides.
 * Reference: noorjsdivs/shopcartpro-yt HomeBanner, ProductGrid,
 * HomeCategories, ShopByBrands and ShopFeatures.
 */
type Make = { slug: string; name: string; ar: string; photo?: string; logo?: string };
type Model = { id: string; brand: string; slug: string; name: Text; years: number[] };
type Category = { slug: string; name: Text; image?: string };

export function ShopCartProHome({
  locale, brands, models, categories, products, offers, vehicle, fitments,
}: {
  locale: Locale;
  brands: Make[];
  models: Model[];
  categories: Category[];
  products: Product[];
  offers: Product[];
  vehicle?: Vehicle;
  fitments: Record<string, boolean>;
}) {
  const ar = locale === "ar";
  const priority = ["chevrolet", "opel", "peugeot", "mg", "citroen"];
  const orderedBrands = [...brands].sort((a,b) =>
    (priority.includes(a.slug) ? priority.indexOf(a.slug) : 99) -
    (priority.includes(b.slug) ? priority.indexOf(b.slug) : 99));
  const headings = {
    featured: ar ? "اختيارات من الكتالوج" : "Selected from the catalog",
    featuredDetail: ar ? "اختيارات من قطع الغيار المتاحة لموديلات مختلفة" : "Explore selected parts from our catalog",
    categories: ar ? "قطع الغيار حسب احتياجك" : "Explore by part",
    categoriesDetail: ar ? "دور على القطع اللي محتاجها حسب نوعها" : "Find parts by product category",
    brands: ar ? "اختار ماركة عربيتك" : "Your car, your make",
    brandsDetail: ar ? "اختار ماركة عربيتك وشوف قطع الغيار المناسبة" : "Discover parts by vehicle make",
    features: ar ? "ليه تختار MOPC؟" : "Why Choose MOPC?",
  };

  return <div className={styles.page+" reference-home-layout"} dir={ar ? "rtl" : "ltr"}>
    {/* Atelier editorial hero: car imagery and clear shopping actions. */}
    <section className={styles.banner+" mopc-new-hero"} aria-label={ar?"ابحث عن قطع غيار عربيتك":"Find car spare parts"}>
      <div className={styles.bannerCopy}>
        <span className={styles.heroKicker}><i aria-hidden="true"/>{ar?"MOPC — قطع غيار السيارات":"MOPC — AUTO PARTS SPECIALISTS"}</span>
        <h1>{ar?"قطع غيار تليق":"Parts worthy of"}<br/><em>{ar?"بعربيتك.":"your car."}</em></h1>
        <p className={styles.bannerDesc}>{ar?"ابدأ بماركة عربيتك وموديلها. اعرف تفاصيل كل قطعة، قارن الخيارات واختار وأنت مطمّن.":"Start with your make and model. See the details, compare options and choose with confidence."}</p>
        <div className={styles.heroActions}>
          <a className={styles.primary} href="#vehicle-finder">{ar?"اختار عربيتك":"Find my vehicle"}<span className={styles.ctaIcon}><ArrowUpRight size={17} strokeWidth={1.65}/></span></a>
          <Link className={styles.secondary} href={`/${locale}/catalog`}>{ar?"كل قطع الغيار":"Browse all parts"}</Link>
        </div>
      </div>
      <div className={styles.bannerVisual} aria-hidden="true">
        <Image src="/images/vehicles/showcase/opel-insginia-a.webp" alt="" width={1100} height={733} priority sizes="(max-width:820px) 100vw, 58vw" className={styles.heroImage}/>
      </div>
    </section>
    <section id="vehicle-finder" className={styles.finderPanel+" reference-desktop-finder"} aria-label={ar ? "البحث حسب العربية" : "Find by vehicle"}>
      <div className={styles.finderIntro}><span className={styles.finderSymbol}><CarFront size={23} strokeWidth={1.6} aria-hidden="true"/></span><span><strong>{ar ? "اختار عربيتك" : "Find your fit"}</strong><small>{ar?"ماركة، موديل، سنة":"Make, model, year"}</small></span></div>
      <div className={styles.finder}>
        <HomeVehicleFinder locale={locale}
          brands={brands.map(b => ({slug:b.slug,label:ar?b.ar:b.name}))}
          models={models.map(m=>({brand:m.brand,slug:m.slug,label:m.name[locale],years:m.years}))}/>
      </div>
    </section>

    <div className={styles.trustRow} aria-label={ar?"خدمات MOPC":"MOPC services"}>
      <Link href={`/${locale}/request-part`}><CarFront size={21} strokeWidth={1.7}/><span>{ar?"مساعدة في اختيار القطعة":"Fitment assistance"}</span></Link>
      <Link href={`/${locale}/policies/shipping`}><Truck size={21} strokeWidth={1.7}/><span>{ar?"شحن داخل مصر":"Delivery in Egypt"}</span></Link>
      <Link href={`/${locale}/installments`}><Wallet size={21} strokeWidth={1.7}/><span>{ar?"دفع وتقسيط":"Payment & installments"}</span></Link>
      <Link href={`/${locale}/policies/returns`}><ShieldCheck size={21} strokeWidth={1.7}/><span>{ar?"سياسة إرجاع واضحة":"Clear returns policy"}</span></Link>
    </div>
    <section className={styles.section} id="brands">
      <SectionHeading title={headings.brands} description={headings.brandsDetail}/>
      <div><div className={styles.brands}>
        {orderedBrands.map(b=><Link className={styles.brandCard} key={b.slug} href={`/${locale}/brands/${b.slug}`} prefetch={false}>
          {(["chevrolet","opel","peugeot","mg","citroen"].includes(b.slug)) ?
            <Image
              src={b.slug==="chevrolet" ? "/images/brands/chevrolet.png" : b.slug==="citroen" ? "/images/brands/citroen-2022.svg" : `/images/brands/${b.slug}.svg`}
              alt={b.name} width={120} height={68} unoptimized
              className={b.slug==="chevrolet" ? styles.brandLogo : b.slug==="mg" ? styles.brandLogoMg : styles.brandLogoDark}
            /> :
            b.logo ? <img src={b.logo} alt={b.name} loading="lazy" /> :
            <span className={styles.brandLettermark} aria-label={b.name}>{b.name}</span>}
          <strong>{ar ? b.ar : b.name}</strong><ArrowUpRight size={15} strokeWidth={1.6} className={styles.brandArrow} aria-hidden="true"/>
        </Link>)}
      </div></div>
    </section>

    <section className={styles.section+" reference-category-strip"} id="categories">
      <SectionHeading title={headings.categories} description={headings.categoriesDetail}/>
      <div className="reference-desktop-category-panel">
        <div className={styles.categories+" reference-desktop-category-grid"}>
          {categories.filter(c=>!["parts","spare-parts"].includes(c.slug)).map(cat=>
            <Link className={styles.categoryCard+" reference-desktop-category-tile"} href={`/${locale}/categories/${cat.slug}`} key={cat.slug} prefetch={false}>
              <span className={styles.categoryThumb+" reference-desktop-category-image"}>{cat.image
                ? <img src={cat.image} alt="" loading="lazy" decoding="async"/>
                : <CarFront aria-hidden="true" size={42}/>}</span>
              <span className={styles.categoryLabel}><strong>{cat.name[locale]}</strong><ArrowUpRight size={17} strokeWidth={1.6} aria-hidden="true"/></span>
            </Link>)}
        </div>
      </div>
    </section>

    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={headings.featured} description={headings.featuredDetail}
        products={products.slice(0,8)} vehicle={vehicle} fitments={fitments} carCatalog={{brands,models}}/>
    </Suspense>

    <div className={styles.referencePromos}>
      <Link href={`/${locale}/offers`}><Zap size={24}/><strong>{ar?"عروض قطع الغيار":"Parts offers"}</strong><small>{ar?"شوف الخصومات":"Explore discounts"}</small></Link>
      <Link href={`/${locale}/request-part`}><CarFront size={24}/><strong>{ar?"مش لاقي قطعة؟":"Find your part"}</strong><small>{ar?"اطلب مساعدة":"Ask for help"}</small></Link>
    </div>
    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={ar ? "عروض قطع الغيار" : "Special Offers"}
        description={ar ? "خصومات فعلية على قطع غيار مختارة" : "Real discounts on selected parts"}
        products={offers.filter(p=>p.status==="published" && p.orderable && !p.demo && p.sale!==null && p.sale<p.price).slice(0,8)}
        vehicle={vehicle} fitments={fitments} carCatalog={{brands,models}} offers/>
    </Suspense>

    <section className={styles.section}>
      <SectionHeading title={headings.features} description={ar ? "اختيار أوضح وشراء أسهل" : "A more confident way to shop"}/>
      <div className={styles.features}>
        {[
          {icon:ShieldCheck,ar:"توافق القطع",en:"Clear Compatibility",arDesc:"ماركة وموديل وسنين العربية",enDesc:"Car make, model and model years"},
          {icon:Truck,ar:"معلومات التوصيل",en:"Delivery Details",arDesc:"راجع خيارات الشحن عند الطلب",enDesc:"Review delivery at checkout"},
          {icon:Wallet,ar:"طرق دفع متعددة",en:"Flexible Payments",arDesc:"اختار طريقة الدفع المتاحة ليك",enDesc:"Choose available payment methods"},
          {icon:Headset,ar:"مساعدة في الاختيار",en:"Parts Assistance",arDesc:"اسألنا عن القطعة المناسبة",enDesc:"Ask for help choosing a part"},
        ].map(({icon:Icon,...feature})=><div className={styles.featureCard} key={feature.en}>
          <span className={styles.featureIcon}><Icon size={36} strokeWidth={1.7}/></span>
          <h3>{ar?feature.ar:feature.en}</h3><p>{ar?feature.arDesc:feature.enDesc}</p>
        </div>)}
      </div>
    </section>

    <section className={styles.help}>
      <div>
      <h2>{ar ? "مش لاقي قطعة؟" : "Can't find the part you need?"}</h2>
      <p>{ar ? "ابعت بيانات العربية والقطعة، ونساعدك تختار." : "Share your car and part details, and we'll help you find it."}</p></div>
      <Link href={`/${locale}/request-part`} className={styles.primary}>{ar?"اطلب مساعدة":"Ask For Help"} <ArrowUpRight size={18}/></Link>
    </section>
  </div>;
}

function SectionHeading({title,description}:{title:string;description:string}) {
  return <header className={styles.heading}><h2>{title}</h2><p>{description}</p></header>;
}

async function ProductSection({locale,title,description,products,vehicle,fitments,carCatalog,offers=false}:{
  locale:Locale; title:string; description:string; products:Product[]; vehicle?:Vehicle;
  fitments:Record<string,boolean>;
  carCatalog:{
    brands:{slug:string;name:string;ar:string}[];
    models:{id:string;brand:string;slug:string;name:Text}[];
  };
  offers?:boolean;
}) {
  if(!products.length) return null;
  const ar=locale==="ar";
  // One batch for the entire row: no per-card image or fitment requests.
  const media=await firstProductImages(products.map(p=>p.id)).catch(()=>({} as Awaited<ReturnType<typeof firstProductImages>>));
  return <section className={styles.section+" reference-product-section"}>
    <div className={styles.productHeading}>
      <SectionHeading title={title} description={description}/>
      <Link href={offers?`/${locale}/offers`:`/${locale}/catalog`}>
        {ar?"عرض الكل":"View all"} <ArrowUpRight size={16}/>
      </Link>
    </div>
    <div className={listingStyles.grid+" reference-home-products"}>
      {products.map(p=><ShopCartProCatalogCard
        key={p.id}
        product={p}
        locale={locale}
        cover={media[p.id]}
        vehicle={vehicle}
        confirmed={fitments[p.id]}
        carCatalog={carCatalog}
        headingLevel={3}
      />)}
    </div>
  </section>;
}
