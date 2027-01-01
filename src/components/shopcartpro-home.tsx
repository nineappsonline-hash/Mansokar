import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { firstProductImages } from "@/lib/db";
import { availablePayments } from "@/lib/payments";
import { type Locale, type Product, type Text, type Vehicle } from "@/lib/catalog";
import { HomeVehicleFinder } from "./home-vehicle-finder";
import { ArrowUpRight, CarFront, Headset, ShieldCheck, Truck, Wallet, ChevronLeft, Banknote } from "lucide-react";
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
  const methods = availablePayments();
  // Use locally hosted brand artwork rather than typographic placeholders.
  const paymentLogos = [
    ...(methods.includes("card") ? [
      { name: "Visa", file: "visa.svg" },
      { name: "Mastercard", file: "mastercard.svg" },
      { name: "Fawry", file: "fawry.svg" },
    ] : []),
    ...(methods.includes("instapay") ? [{ name: "InstaPay", file: "instapay.webp" }] : []),
    ...(methods.includes("wallet") ? [{ name: "Vodafone Cash", file: "vodafone.webp" }] : []),
  ];
  // These finance providers appeared in the previous store artwork or payment
  // verification. The specific options/eligibility are determined by EasyKash.
  const financeLogos = methods.includes("card") ? [
    { name: "Valu", file: "valu.webp" },
    { name: "Contact", file: "contact.webp" },
    { name: "Souhoola", file: "souhoola.webp", surface: styles.souhoolaBadge },
    { name: "Aman", file: "aman.webp", surface: styles.amanBadge },
    { name: "Forsa", file: "forsa.webp" },
  ] : [];
  const priority = ["chevrolet", "opel", "peugeot", "mg", "citroen"];
  const orderedBrands = [...brands].sort((a,b) =>
    (priority.includes(a.slug) ? priority.indexOf(a.slug) : 99) -
    (priority.includes(b.slug) ? priority.indexOf(b.slug) : 99));
  const categoryList = categories.filter(c => !["parts","spare-parts"].includes(c.slug));
  const categoryPriority = ["filters","brakes","oils-fluids","suspension"];
  const orderedCategories = [...categoryList].sort((a,b)=>(categoryPriority.includes(a.slug)?categoryPriority.indexOf(a.slug):99)-(categoryPriority.includes(b.slug)?categoryPriority.indexOf(b.slug):99));
  const headings = {
    featured: ar ? "قطع غيار مختارة" : "Selected parts",
    featuredDetail: ar ? "تصفح الماركات والمواصفات والأسعار" : "Compare brands, specifications and prices",
    categories: ar ? "تسوق حسب القسم" : "Shop by category",
    categoriesDetail: ar ? "كل احتياجات الصيانة وقطع الغيار في مكان واحد" : "Maintenance and replacement parts in one place",
    brands: ar ? "تسوق حسب ماركة العربية" : "Shop by car make",
  };

  return <div className={styles.page+" reference-home-layout"} dir={ar ? "rtl" : "ltr"}>
    {/* Precision: product discovery is the first task, not a second screen. */}
    <div className={styles.precisionMasthead}>
      <section className={styles.banner+" mopc-new-hero"} aria-label={ar?"قطع غيار عربيتك":"Parts for your vehicle"}>
        <div className={styles.bannerVisual} aria-hidden="true">
          <picture>
            <source media="(max-width: 820px)" srcSet="/images/vehicles/showcase/opel-astra-j-mobile-v1.webp"/>
            <img src="/images/vehicles/showcase/opel-astra-j.webp" alt="" width={1100} height={733} loading="eager" fetchPriority="high" decoding="async" className={styles.heroImage}/>
          </picture>
        </div>
        <div className={styles.bannerCopy}>
          <h1>{ar?"كل قطعة.":"The right part."}<br/><em>{ar?"فرق في الأداء.":"Every detail matters."}</em></h1>
          <p className={styles.bannerDesc}>{ar?"قطع غيار لسيارتك، من الصيانة الدورية لأدق التفاصيل.":"From routine maintenance to the smallest details."}</p>
          <Link className={styles.heroBrowse} href={`/${locale}/catalog`}>{ar?"تصفح المنتجات":"Explore all parts"}<ArrowUpRight size={17} strokeWidth={1.7}/></Link>
        </div>
      </section>
      <section id="vehicle-finder" className={styles.finderPanel+" reference-desktop-finder"} aria-label={ar ? "البحث حسب العربية" : "Find by vehicle"}>
        <div className={styles.finderIntro}>
          <span className={styles.finderSymbol}><CarFront size={23} strokeWidth={1.65} aria-hidden="true"/></span>
          <span><strong>{ar ? "قطع غيار عربيتك" : "Find your car parts"}</strong><small>{ar?"اختار الماركة والموديل والسنة":"Choose make, model and year"}</small></span>
        </div>
        <div className={styles.finder}>
          <HomeVehicleFinder locale={locale}
            brands={brands.map(b => ({slug:b.slug,label:ar?b.ar:b.name}))}
            models={models.map(m=>({brand:m.brand,slug:m.slug,label:m.name[locale],years:m.years}))}/>
        </div>
        <Link className={styles.finderHelp} href={`/${locale}/request-part`}><Headset size={18} strokeWidth={1.65}/>{ar?"مش متأكد من القطعة؟ اسألنا":"Not sure which part? Ask us"}</Link>
      </section>
    </div>

    <div className={styles.trustRow+" "+styles.directoryTrust} aria-label={ar?"خدمات MOPC":"MOPC services"}>
      <Link href={`/${locale}/request-part`}><CarFront size={21} strokeWidth={1.7}/><span>{ar?"مساعدة في اختيار القطعة":"Fitment assistance"}</span></Link>
      <Link href={`/${locale}/policies/shipping`}><Truck size={21} strokeWidth={1.7}/><span>{ar?"توصيل لأي مكان في مصر":"Delivery anywhere in Egypt"}</span></Link>
      <Link href={`/${locale}/installments`}><Wallet size={21} strokeWidth={1.7}/><span>{ar?"دفع وتقسيط":"Payment & installments"}</span></Link>
      <Link href={`/${locale}/policies/returns`}><ShieldCheck size={21} strokeWidth={1.7}/><span>{ar?"سياسة إرجاع واضحة":"Clear returns policy"}</span></Link>
    </div>
    <section className={styles.directoryBrands} id="brands">
      <div className={styles.directoryHeading}>
        <div><h2>{headings.brands}</h2><p>{ar?"قطع غيار للماركات اللي بنخدمها":"Explore parts for the makes we cover"}</p></div>
        <span className={styles.directoryCount}><bdi>{orderedBrands.length}</bdi> {ar?"ماركات":"makes"}</span>
      </div>
      <div className={styles.directoryBrandGrid}>
        {orderedBrands.map(b=><Link className={`${styles.directoryBrand} ${priority.includes(b.slug) ? styles.cinematicBrand : ""}`} data-make={b.slug} key={b.slug} href={`/${locale}/brands/${b.slug}`} prefetch={false}>
          <span className={styles.directoryBrandMark}>
            {priority.includes(b.slug) && <img className={styles.cinematicPhoto} src={`/images/cinematic/${b.slug}-v2.webp`} alt="" width={700} height={875} loading="lazy" decoding="async"/>}
            {(["chevrolet","opel","peugeot","mg","citroen"].includes(b.slug)) ?
              <Image
                src={b.slug==="chevrolet" ? "/images/brands/chevrolet.png" : b.slug==="citroen" ? "/images/brands/citroen-2022.svg" : `/images/brands/${b.slug}.svg`}
                alt="" width={120} height={68} unoptimized
                className={`${styles.cinematicLogo} ${b.slug==="chevrolet" ? styles.brandLogo : b.slug==="mg" ? styles.brandLogoMg : styles.brandLogoDark}`}
              /> :
              b.logo ? <img src={b.logo} alt="" loading="lazy" /> :
              <span className={styles.brandLettermark}>{b.name}</span>}
          </span>
          <span className={styles.directoryBrandName}><strong>{ar ? b.ar : b.name}</strong><ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true"/></span>
        </Link>)}
      </div>
    </section>

    <section className={styles.directorySection+" reference-category-strip"} id="categories">
      <div className={styles.directoryHeading}>
        <div><h2>{headings.categories}</h2><p>{headings.categoriesDetail}</p></div>
        <Link className={styles.directoryAll} href={`/${locale}/catalog`}>{ar?"كل المنتجات":"All parts"}<ArrowUpRight size={17} strokeWidth={1.6}/></Link>
      </div>
      <div className={styles.directoryGrid} aria-label={ar?"أقسام قطع الغيار":"Part categories"}>
        {orderedCategories.map(cat=><Link className={styles.directoryTile} href={`/${locale}/categories/${cat.slug}`} key={cat.slug} prefetch={false}>
          <span className={styles.directoryPhoto}>{cat.image
            ? <img src={cat.image} alt="" loading="lazy" decoding="async"/>
            : <CarFront size={38} strokeWidth={1.5} aria-hidden="true"/>}</span>
          <span className={styles.directoryTileLabel}><strong>{cat.name[locale]}</strong><ChevronLeft size={17} strokeWidth={1.6} aria-hidden="true"/></span>
        </Link>)}
        <Link className={styles.directoryTile+" "+styles.directoryExplore} href={`/${locale}/request-part`}>
          <span className={styles.directoryExploreIcon}><ArrowUpRight size={32} strokeWidth={1.5}/></span>
          <span><strong>{ar?"مش لاقي قطعة؟":"Can’t find a part?"}</strong><small>{ar?"اطلب المساعدة":"Get help finding it"}</small></span>
        </Link>
      </div>
    </section>

    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={headings.featured} description={headings.featuredDetail}
        products={products.slice(0,4)} vehicle={vehicle} fitments={fitments} carCatalog={{brands,models}}/>
    </Suspense>

    <section className={styles.serviceBand}>
      <div className={`${styles.serviceFeature} ${styles.cinematicService} ${styles.helpBanner}`}>
        <img className={styles.serviceBackdrop} src="/images/categories/mechanical-parts.webp" alt="" loading="lazy" decoding="async" width={1672} height={941}/>
        <div className={styles.serviceContent}>
          <h2>{ar?"مش متأكد من القطعة؟":"Need help finding a part?"}</h2>
          <p>{ar?"ابعت بيانات عربيتك ورقم القطعة، ونساعدك تختار.":"Share the car and part details so we can help."}</p>
          <Link href={`/${locale}/request-part`}>{ar?"اطلب مساعدة":"Get help"}<ArrowUpRight size={18}/></Link>
        </div>
      </div>
      <div className={`${styles.serviceFeature} ${styles.cinematicService} ${styles.paymentBanner}`}>
        <img className={styles.serviceBackdrop} src="/images/cinematic/payment-card-v1.webp" alt="" loading="lazy" decoding="async" width={840} height={560}/>
        <div className={styles.serviceContent}>
          <h2>{ar?"ادفع بالطريقة اللي تناسبك":"Payment, your way"}</h2>
          <ul className={styles.paymentBadges} aria-label={ar?"طرق الدفع":"Payment methods"}>
            {paymentLogos.map(logo=><li key={logo.name}><img src={`/images/payment-logos/${logo.file}`} alt={logo.name} width={64} height={32} loading="lazy" decoding="async"/></li>)}
            {methods.includes("cod") && <li className={styles.cashBadge} aria-label={ar?"الدفع عند الاستلام":"Cash on delivery"} title={ar?"الدفع عند الاستلام":"Cash on delivery"}><Banknote size={29} strokeWidth={1.8}/></li>}
          </ul>
          {financeLogos.length > 0 && <>
            <ul className={styles.paymentBadges} aria-label={ar?"شركات التقسيط عبر EasyKash":"Installment providers via EasyKash"}>
              {financeLogos.map(logo=><li key={logo.name} className={logo.surface}><img src={`/images/payment-logos/${logo.file}`} alt={logo.name} width={64} height={32} loading="lazy" decoding="async"/></li>)}
            </ul>
            <small className={styles.paymentNote}>{ar?"خيارات التقسيط حسب المتاح وقت الدفع":"Installment options subject to availability"}</small>
          </>}
          <Link href={`/${locale}/installments`}>{ar?"طرق الدفع والتقسيط":"Payment options"}<ArrowUpRight size={18}/></Link>
        </div>
      </div>
    </section>
    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={ar ? "عروض قطع الغيار" : "Special Offers"}
        description={ar ? "خصومات فعلية على قطع غيار مختارة" : "Real discounts on selected parts"}
        products={offers.filter(p=>p.status==="published" && p.orderable && !p.demo && p.sale!==null && p.sale<p.price).slice(0,4)}
        vehicle={vehicle} fitments={fitments} carCatalog={{brands,models}} offers/>
    </Suspense>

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
