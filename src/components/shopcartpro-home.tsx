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
    featured: ar ? "منتجات مميزة" : "Featured Products",
    featuredDetail: ar ? "اختيارات من قطع الغيار المتاحة لموديلات مختلفة" : "Explore selected parts from our catalog",
    categories: ar ? "الأقسام الأكثر طلبًا" : "Popular Categories",
    categoriesDetail: ar ? "دور على القطع اللي محتاجها حسب نوعها" : "Find parts by product category",
    brands: ar ? "تسوق حسب ماركة العربية" : "Shop By Brands",
    brandsDetail: ar ? "اختار ماركة عربيتك وشوف قطع الغيار المناسبة" : "Discover parts by vehicle make",
    features: ar ? "ليه تختار MOPC؟" : "Why Choose MOPC?",
  };

  return <div className={styles.page+" reference-home-layout"} dir={ar ? "rtl" : "ltr"}>
    {/* The original template's gradient banner, adapted with real car imagery and truthful MOPC copy. */}
    <section className={styles.finderPanel+" reference-desktop-finder"} aria-label={ar ? "البحث حسب العربية" : "Find by vehicle"}>
      <div className={styles.finderIntro}><CarFront size={24}/><div><strong>{ar ? "اختار عربيتك" : "Find your fit"}</strong><p>{ar ? "حدد الماركة والموديل وسنة الصنع" : "Select make, model and year"}</p></div></div>
      <div className={styles.finder}>
        <HomeVehicleFinder locale={locale}
          brands={brands.map(b => ({slug:b.slug,label:ar?b.ar:b.name}))}
          models={models.map(m=>({brand:m.brand,slug:m.slug,label:m.name[locale],years:m.years}))}/>
      </div>
    </section>

    <section className={styles.section+" reference-category-strip"} id="categories">
      <SectionHeading title={headings.categories} description={headings.categoriesDetail}/>
      <div className={styles.categoryPanel+" reference-desktop-category-panel"}>
        <div className={styles.categories+" reference-desktop-category-grid"}>
          {categories.filter(c=>!["parts","spare-parts"].includes(c.slug)).slice(0,12).map(cat=>
            <Link className={styles.categoryCard+" reference-desktop-category-tile"} href={`/${locale}/categories/${cat.slug}`} key={cat.slug} prefetch={false}>
              <span className={styles.categoryThumb+" reference-desktop-category-image"}>{cat.image
                ? <img src={cat.image} alt="" loading="lazy" decoding="async"/>
                : <CarFront aria-hidden="true" size={42}/>}</span>
              <strong>{cat.name[locale]}</strong>
              <span className={styles.explore}>{ar ? "تصفح القسم" : "Explore"} <ArrowUpRight size={15}/></span>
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
      <Link href={`/${locale}/request-part`}><CarFront size={24}/><strong>{ar?"القطعة اللي محتاجها":"Find your part"}</strong><small>{ar?"اطلب مساعدة":"Ask for help"}</small></Link>
    </div>
    <section className={styles.banner} aria-label={ar ? "ابحث عن قطع غيار عربيتك" : "Find car spare parts"}>
      <div className={styles.bannerCopy}>
        <span className={styles.pill}><Zap size={16} /> {ar ? "تسوق قطع غيار عربيتك بسهولة" : "Your car parts, made easier"}</span>
        <h1>{ar ? "القطعة الصح" : "The Right Part"}<br/><em>{ar ? "من أول مرة." : "First Time."}</em></h1>
        <p className={styles.bannerDesc}>{ar
          ? "قطع غيار شيفروليه وأوبل وبيجو وMG، بمعلومات واضحة عن التوافق والأسعار."
          : "Explore Chevrolet, Opel, Peugeot and MG parts with clear prices and compatibility."}</p>
        <div className={styles.chips}>
          <span><ShieldCheck size={17}/>{ar ? "توافق واضح" : "Fitment details"}</span>
          <span><ShoppingBag size={17}/>{ar ? "تسوق بسهولة" : "Easy shopping"}</span>
          <span><Wallet size={17}/>{ar ? "دفع مرن" : "Flexible payment"}</span>
        </div>
        <div className={styles.heroActions}>
          <Link className={styles.primary} href={`/${locale}/catalog`}><ShoppingBag size={19}/>{ar ? "تسوق الآن" : "Shop Now"}</Link>
          <Link className={styles.secondary} href={`/${locale}/offers`}><Zap size={18}/>{ar ? "شوف العروض" : "View Offers"}</Link>
        </div>
      </div>
      <div className={styles.bannerVisual} aria-hidden="true">
        <div className={styles.imageHalo} />
        <Image src="/images/cyan/hero-blue.webp" alt="" width={780} height={540} priority sizes="(max-width: 800px) 92vw, 48vw" className={styles.heroImage}/>
        <div className={styles.floatTag}><ShieldCheck size={23}/><span>MOPC<br/><b>AUTO PARTS</b></span></div>
      </div>
    </section>

    <section className={styles.section} id="brands">
      <SectionHeading title={headings.brands} description={headings.brandsDetail}/>
      <div className={styles.brandPanel}><div className={styles.brands}>
        {orderedBrands.map(b=><Link className={styles.brandCard} key={b.slug} href={`/${locale}/brands/${b.slug}`} prefetch={false}>
          {(["chevrolet","opel","peugeot","mg","citroen"].includes(b.slug)) ?
            <Image
              src={b.slug==="chevrolet" ? "/images/brands/chevrolet.png" : b.slug==="citroen" ? "/images/brands/citroen-2022.svg" : `/images/brands/${b.slug}.svg`}
              alt={b.name} width={120} height={68} unoptimized
              className={b.slug==="chevrolet" ? styles.brandLogo : b.slug==="mg" ? styles.brandLogoMg : styles.brandLogoDark}
            /> :
            b.logo ? <img src={b.logo} alt={b.name} loading="lazy" /> :
            <span className={styles.brandLettermark} aria-label={b.name}>{b.name}</span>}
          <strong>{ar ? b.ar : b.name}</strong>
        </Link>)}
      </div></div>
    </section>

    <Suspense fallback={<div className={styles.loading} aria-busy="true"/>}>
      <ProductSection locale={locale} title={ar ? "المنتجات اللي عليها خصومات" : "Special Offers"}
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
      <div><span>{ar ? "محتاج مساعدة؟" : "Need some help?"}</span>
      <h2>{ar ? "مش لاقي القطعة اللي محتاجها؟" : "Can't find the part you need?"}</h2>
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
    <SectionHeading title={title} description={description}/>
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
    <div className={styles.viewAll}>
      <Link href={offers?`/${locale}/offers`:`/${locale}/catalog`}>
        {ar?"عرض كل المنتجات":"Browse All Products"} <ArrowUpRight size={17}/>
      </Link>
    </div>
  </section>;
}
