import Link from "next/link";
import { BadgeCheck } from "lucide-react";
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
  const href=productContextHref(locale,p.slug,context && p.name.en !== raw.name.en?context:undefined);
  const rows=productCardVehicles(raw,carCatalog,locale,context??(vehicle?carContext({make:vehicle.brand,model:vehicle.model,year:vehicle.year},carCatalog.models,carCatalog.brands):undefined),contextMatched||confirmed);
  const ar=locale==="ar";
  const src=cover?.url?.trim()||(p.demo?partArt(p.category):"/images/part-placeholder.svg");
  const fallbackAlt=ar?"صورة توضيحية عامة؛ صورة المنتج غير متاحة":"Generic placeholder; product photo unavailable";
  const alt=cover?.alt?.[locale]?.trim()||(p.demo?fallbackAlt:`${p.name[locale]} · ${p.manufacturer} · ${p.partNumber}`);
  const optimized=/^https:\/\/i\.postimg\.cc\/[^?#]+\.png(?:[?#]|$)/i.test(src);
  const discount=p.sale!==null&&p.price>0&&p.sale<p.price?Math.round((p.price-p.sale)*100/p.price):0;
  const Heading=headingLevel===2?"h2":"h3";
  const cartVehicle=vehicle?{make:vehicle.brand,model:vehicle.model,year:vehicle.year}:context?{make:context.make,model:context.model,year:context.year}:undefined;
  const first=rows[0];
  const model=first?carCatalog.models.find(m=>m.id===first.id):undefined;
  const brand=model?carCatalog.brands.find(b=>b.slug===model.brand):undefined;
  return <article className={`${styles.card} scp-native-card`} aria-label={p.name[locale]}>
    <div className={`${styles.media} scp-native-media`}>
      <Link href={href} prefetch={false} data-analytics="select_item" data-productid={p.id} className={styles.imageLink}>
        <ProductCardImage src={src} alt={alt} optimizeRemotePng={optimized} missingAlt={fallbackAlt}/>
      </Link>
      <FavoriteButton id={p.id} locale={locale}/>
      {discount>0&&<b className={styles.discount}>{ar?"خصم":"SALE"} <span dir="ltr">{discount}%</span></b>}
      {p.demo&&<span className={styles.demo}>{ar?"منتج تجريبي":"Demo product"}</span>}
    </div>
    <div className={`${styles.content} scp-native-details`}>
      <div className={styles.categoryLabel}>{p.category.replace(/[-_]/g, " ")}</div>
      <div className={styles.identity}>
        <span>{p.manufacturer}</span>
        <span className={styles.type}>{p.type==="oem"?<><BadgeCheck size={13}/>{ar?"أصلي":"Original"}</>:(ar?"بديل":"Aftermarket")}</span>
      </div>
      <Heading className={styles.title}><Link href={href} prefetch={false} data-analytics="select_item" data-productid={p.id}>{p.name[locale]}</Link></Heading>
      <div className={styles.partNumber}><span>{ar?"رقم القطعة":"Part no."}</span> <bdi dir="ltr">{p.partNumber}</bdi></div>
      {first&&model?<div className={styles.compatibility} aria-label={ar?"توافق القطعة مع السيارات":"Vehicle compatibility"}>
        <span className={styles.compatibilityMain} title={`${brand?(ar?brand.ar:brand.name):model.brand} ${model.name[locale]} ${first.years || (ar?"كل السنوات":"All years")}`}>
          <span>{brand?(ar?brand.ar:brand.name):model.brand}</span>
          <strong>{model.name[locale]}</strong>
          <bdi dir="ltr">{first.years || (ar?"كل السنوات":"All years")}</bdi>
        </span>
        {rows.length>1&&<Link className={styles.moreModels} href={href}>+{rows.length-1} {ar?"موديلات":"more"}</Link>}
      </div>:<p className={styles.note}>{ar?"راجع توافق القطعة قبل الطلب":"Check compatibility before ordering"}</p>}
      <div className={styles.availability}>{p.orderable ? (ar?"متاح للطلب":"Available to order") : (ar?"غير متاح حاليًا":"Currently unavailable")}</div>
      <div className={styles.bottom}>
        <div className={styles.price}>
          <strong>{money(p.sale??p.price,locale)}</strong>
          {discount>0&&<del>{money(p.price,locale)}</del>}
        </div>
        <div className={styles.actions}>
          <PurchaseButtons product={{id:p.id,orderable:p.orderable}} locale={locale} label={p.name[locale]} compact vehicle={cartVehicle}/>
          <PurchaseButtons product={{id:p.id,orderable:p.orderable}} locale={locale} label={p.name[locale]} showAdd={false} vehicle={cartVehicle}/>
        </div>
      </div>
    </div>
  </article>;
}
