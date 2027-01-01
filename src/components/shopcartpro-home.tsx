import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { firstProductImages } from "@/lib/db";
import { type Locale, type Product, type Text, type Vehicle } from "@/lib/catalog";
import { HomeVehicleFinder } from "./home-vehicle-finder";
import { ArrowUpRight, CarFront, Headset, ShieldCheck, Truck, Wallet, ChevronLeft } from "lucide-react";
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
  const categoryList = categories.filter(c => !["parts","spare-parts"].includes(c.slug));
  const leadSlugs = ["filters","brakes","oils-fluids"];
  const leadCategories = leadSlugs.map(slug => categoryList.find(c=>c.slug===slug)).filter((c): c is Category => Boolean(c));
  const otherCategories = categoryList.filter(c=>!leadCategories.some(lead=>lead.slug===c.slug));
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
          <Image src="/images/vehicles/showcase/opel-astra-j.webp" alt="" width={1100} height={733} priority sizes="(max-width:820px) 100vw, 60vw" className={styles.heroImage}/>
        </div>
        <div className={styles.bannerCopy}>
          <span className={styles.heroKicker}><i aria-hidden="true"/>{ar?"MOPC · قطع غيار السيارات":"MOPC · AUTO PARTS"}</span>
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

    <div className={styles.trustRow} aria-label={ar?"خدمات MOPC":"MOPC services"}>
      <Link href={`/${locale}/request-part`}><CarFront size={21} strokeWidth={1.7}/><span>{ar?"مساعدة في اختيار القطعة":"Fitment assistance"}</span></Link>
      <Link href={`/${locale}/policies/shipping`}><Truck size={21} strokeWidth={1.7}/><span>{ar?"شحن داخل مصر":"Delivery in Egypt"}</span></Link>
      <Link href={`/${locale}/installments`}><Wallet size={21} strokeWidth={1.7}/><span>{ar?"دفع وتقسيط":"Payment & installments"}</span></Link>
      <Link href={`/${locale}/policies/returns`}><ShieldCheck size={21} strokeWidth={1.7}/><span>{ar?"سياسة إرجاع واضحة":"Clear returns policy"}</span></Link>
    </div>
    <section className={styles.makeSection} id="brands">
      <h2>{headings.brands}</h2>
      <div className={styles.brands}>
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
      </div>
    </section>

    <section className={styles.section+" reference-category-strip"} id="categories">
      <div className={styles.productHeading}>
        <SectionHeading title={headings.categories} description={headings.categoriesDetail}/>
        <Link href={`/${locale}/catalog`}>{ar?"كل المنتجات":"All parts"}<ArrowUpRight size={16}/></Link>
      </div>
      <div className={styles.leadCategories}>
        {leadCategories.map(cat=><Link className={styles.leadCategory} href={`/${locale}/categories/${cat.slug}`} key={cat.slug} prefetch={false}>
          {cat.image ? <img src={cat.image} alt="" loading="lazy" decoding="async"/> : <CarFront size={42} aria-hidden="true"/>}
          <span className={styles.leadLabel}><strong>{cat.name[locale]}</strong><span><ArrowUpRight size={20} strokeWidth={1.7}/></span></span>
        </Link>)}
      </div>
      <div className={styles.otherCategories} aria-label={ar?"باقي أقسام قطع الغيار":"More part categories"}>
        {otherCategories.map(cat=><Link className={styles.compactCategory} href={`/${locale}/categories/${cat.slug}`} key={cat.slug} prefetch={false}>
          <span className={styles.compactThumb}>{cat.image ? <img src={cat.image} alt="" loading="lazy" decoding="async"/> : <CarFront size={26} aria-hidden="true"/>}</span>
          <strong>{cat.name[locale]}</strong><ChevronLeft size={17} strokeWidth={1.5} aria-hidden="true"/>
        </Link>)}
      </div>
    </section>

    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={headings.featured} description={headings.featuredDetail}
        products={products.slice(0,4)} vehicle={vehicle} fitments={fitments} carCatalog={{brands,models}}/>
    </Suspense>

    <section className={styles.serviceBand}>
      <div className={styles.serviceFeature}>
        <span className={styles.serviceIcon}><Headset size={28} strokeWidth={1.5}/></span>
        <div><h2>{ar?"مش متأكد من القطعة؟":"Need help finding a part?"}</h2><p>{ar?"ابعت بيانات عربيتك ورقم القطعة، ونساعدك تختار.":"Share the car and part details so we can help."}</p></div>
        <Link href={`/${locale}/request-part`}>{ar?"اطلب مساعدة":"Get help"}<ArrowUpRight size={18}/></Link>
      </div>
      <div className={styles.serviceFeature}>
        <span className={styles.serviceIcon}><Wallet size={28} strokeWidth={1.5}/></span>
        <div><h2>{ar?"ادفع بالطريقة اللي تناسبك":"Payment, your way"}</h2><p>{ar?"شوف طرق الدفع والتقسيط المتاحة قبل ما تطلب.":"Explore payment and installment options."}</p></div>
        <Link href={`/${locale}/installments`}>{ar?"طرق الدفع":"Payment options"}<ArrowUpRight size={18}/></Link>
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
