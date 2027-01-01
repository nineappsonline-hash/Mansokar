import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { countryOfOrigin } from "@/lib/product-specifications";
import { fitmentEvidence, readApplications } from "@/lib/product-applications";
import { productCardVehicles, type CardCarCatalog } from "@/lib/product-card-vehicles";
import { money, type Locale, type Product, type Vehicle } from "@/lib/catalog";
import { publicProduct, productContextHref, carContext, type CarContext } from "@/lib/public-product";
import { partArt } from "@/lib/visuals";
import { FavoriteButton } from "./favorite-button";
import { ProductCardImage } from "./product-card-image";
import { PurchaseButtons } from "./purchase-buttons";
import styles from "./shopcartpro-catalog-card.module.css";

/** Native ShopCartPro catalog tile — used for offers, catalog, car and category listings.
 * Keeps MOPC's actual product data, vehicle fitment context, pricing and cart actions.
 */
export function ShopCartProCatalogCard({
  product: raw, locale, cover, vehicle, carCatalog, context, contextMatched=false, confirmed=false, headingLevel=2,
}:{
  product:Product; locale:Locale;
  cover?:{url:string;alt:{ar:string;en:string}};
  vehicle?:Vehicle; carCatalog:CardCarCatalog;
  context?:CarContext; contextMatched?:boolean; confirmed?:boolean;
  headingLevel?:2|3;
}){
  const p=publicProduct(raw,context,contextMatched||confirmed);
  const display=publicProduct(raw);
  const partRef=p.partNumber?.trim() && !/^MOPC-MS-/i.test(p.partNumber) ? p.partNumber.trim() : "";
  const href=productContextHref(locale,p.slug,context && p.name.en !== raw.name.en?context:undefined);
  const cardContext=context??(vehicle?carContext({make:vehicle.brand,model:vehicle.model,year:vehicle.year},carCatalog.models,carCatalog.brands):undefined);
  const rows=productCardVehicles(raw,carCatalog,locale,cardContext,contextMatched||confirmed);
  const evidence=fitmentEvidence(raw.specs,cardContext?.modelId,cardContext?.year,Boolean(vehicle&&confirmed));
  const ar=locale==="ar";
  const origin=countryOfOrigin(p.specs?.country_of_origin);
  const src=cover?.url?.trim()||(p.demo?partArt(p.category):"/images/part-placeholder.svg");
  const fallbackAlt=ar?"صورة توضيحية عامة؛ صورة المنتج غير متاحة":"Generic placeholder; product photo unavailable";
  const alt=cover?.url ? [display.name[locale],p.manufacturer,partRef].filter(Boolean).join(" · ") : fallbackAlt;
  const optimized=/^https:\/\/i\.postimg\.cc\/[^?#]+\.png(?:[?#]|$)/i.test(src);
  const discount=p.sale!==null&&p.price>0&&p.sale<p.price?Math.round((p.price-p.sale)*100/p.price):0;
  const Heading=headingLevel===2?"h2":"h3";
  const cartVehicle=vehicle?{make:vehicle.brand,model:vehicle.model,year:vehicle.year}:context?{make:context.make,model:context.model,year:context.year}:undefined;
  const first=rows[0];
  const model=first?carCatalog.models.find(m=>m.id===first.id):undefined;
  const allYears=first ? readApplications(raw.specs).some(a=>a.model_id===first.id && a.years.length===0) : false;
  const yearLabel=allYears ? (ar?"كل السنوات":"All years") : first?.years || (ar?"الموديل مسجّل":"Model recorded");
  const brand=model?carCatalog.brands.find(b=>b.slug===model.brand):undefined;
  return <article className={`${styles.card} scp-native-card`} aria-label={p.name[locale]}>
    <div className={`${styles.media} scp-native-media`}>
      <Link href={href} prefetch={false} data-analytics="select_item" data-productid={p.id} className={styles.imageLink}>
        <ProductCardImage src={src} alt={alt} optimizeRemotePng={optimized} missingAlt={fallbackAlt}/>
      </Link>
      <span className={styles.favoriteCorner}><FavoriteButton id={p.id} locale={locale}/></span>
      {discount>0&&<b className={styles.discount}>{ar?"خصم":"SALE"} <span dir="ltr">{discount}%</span></b>}
      {p.demo&&<span className={styles.demo}>{ar?"منتج تجريبي":"Demo product"}</span>}
    </div>
    <div className={`${styles.content} scp-native-details`}>
      <div className={styles.identity}>
        <span dir="auto">{p.manufacturer}</span>
        {(p.type==="oem" || origin) && <>{p.type==="oem" && <span className={styles.type}><BadgeCheck size={13}/>{ar?"أصلي":"Original"}</span>}{origin && <span className={styles.origin} dir="auto">{origin}</span>}</>}
      </div>
      {partRef && <div className={styles.partRef}><span>{ar?"رقم القطعة":"Part no."}</span><bdi title={partRef}>{partRef}</bdi></div>}
      <Heading className={styles.title}><Link href={href} prefetch={false} data-analytics="select_item" data-productid={p.id}>{display.name[locale]}</Link></Heading>
      {first&&model?<div className={styles.compatibility} aria-label={ar?"توافق القطعة مع السيارات":"Vehicle compatibility"}>
        <span className={styles.compatibilityMain} title={`${brand?(ar?brand.ar:brand.name):model.brand} ${model.name[locale]} ${yearLabel}`}>
          <span>{brand?(ar?brand.ar:brand.name):model.brand}</span>
          <strong>{model.name[locale]}</strong>
          <bdi dir="auto">{evidence==="unconfirmed" ? (ar?"التوافق غير مؤكد":"Fitment not confirmed") : yearLabel}</bdi>
        </span>
        {rows.length>1&&<Link className={styles.moreModels} href={href} aria-label={ar?`${rows.length-1} موديلات إضافية`:`${rows.length-1} more models`}><bdi dir="ltr">+{rows.length-1}</bdi></Link>}
      </div>:<p className={styles.note}>{ar?"راجع توافق القطعة قبل الطلب":"Check compatibility before ordering"}</p>}
      <div className={styles.bottom}>
        {!p.orderable&&<p className={styles.unavailable}>{ar?"غير متاح للطلب":"Unavailable to order"}</p>}
        <div className={styles.price} dir="ltr">
          <strong>{money(p.sale??p.price,locale)}</strong>
          {discount>0&&<del>{money(p.price,locale)}</del>}
        </div>
        <div className={styles.actions}>
          <PurchaseButtons product={{id:p.id,orderable:p.orderable}} locale={locale} label={p.name[locale]} vehicle={cartVehicle}/>
        </div>
      </div>
    </div>
  </article>;
}
