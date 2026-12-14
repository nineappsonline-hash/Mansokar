import Link from "next/link";
import { money, type Locale } from "@/lib/catalog";
import { catalog, vehicleCatalog } from "@/lib/db";
import { eligibleProduct } from "@/lib/seo-policy";
import { publicProduct } from "@/lib/public-product";
import { readApplications } from "@/lib/product-applications";
import { formatYearRanges } from "@/lib/vehicle-year-ranges";
import { isDuplicateProductAlias } from "@/lib/duplicate-product-aliases";
import styles from "./seo-content.module.css";

const selections = {
  "astra-j": ["f425ab78-d085-4527-a617-2a847eacb9bd", "6694ff31-2e15-49ac-9f08-161ecf51ed6c"],
  mokka: ["0072bea7-aeba-4d44-8cea-35c81796ea6e"],
};

export async function FitmentExamples({ locale, model, current }: {
  locale: Locale; model: keyof typeof selections; current: string;
}) {
  const ids = selections[model];
  const [items, {models}] = await Promise.all([catalog({ ids }), vehicleCatalog()]);
  const car = models.find(m => m.brand === "opel" && m.slug === model);
  if (!car) return null;
  const brakes = model === "astra-j";
  const ar = locale === "ar";
  const links = ids.flatMap(id => {
    const raw = items.find(p => p.id === id);
    if (!raw || isDuplicateProductAlias(id) || !eligibleProduct(raw, locale) ||
        raw.category !== (brakes ? "brakes" : "suspension")) return [];
    const fit = readApplications(raw.specs).find(a => a.model_id === car.id);
    if (!fit) return [];
    const item = publicProduct(raw);
    const years = formatYearRanges(fit.years);
    const price = item.sale ?? item.price;
    return [<Link className={styles.partCard} key={id} href={`/${locale}/products/${item.slug}`}>
      <span className={styles.partName}>{item.name[locale]} · <bdi>{item.manufacturer}</bdi></span>
      <span className={styles.partMeta}><bdi>{item.partNumber}</bdi>{years && <> · <bdi>{years}</bdi></>}</span>
      {price > 0 && <span className={styles.partPrice}>{money(price, locale)}</span>}
    </Link>];
  });
  if (!links.length) return null;
  const section = "brands/opel/astra-j/brakes";
  return <section className={styles.content}>
    <h2>{brakes ? (ar ? "تيل فرامل أوبل أسترا J" : "Opel Astra J brake pads")
      : (ar ? "رقم القطعة وسنوات أوبل موكا" : "Opel Mokka part number and model years")}</h2>
    <p>{brakes ? (ar ? "اختار الأمامي أو الخلفي حسب مكان التركيب، وطابق رقم القطعة مع نظام الفرامل في عربيتك." : "Choose the front or rear axle and check the reference against your brake system.")
      : (ar ? "طابق رقم القطعة مع مواصفات عربيتك قبل الطلب." : "Check the part number against your vehicle specification.")}</p>
    <div className={styles.partGrid}>{links}</div>
    <nav className={styles.links}>
      {brakes && current !== section && <Link href={`/${locale}/${section}`}>{ar ? "تيل وطنابير أوبل أسترا J" : "Opel Astra J brake pads and discs"}</Link>}
      {brakes && current !== "categories/brakes" && <Link href={`/${locale}/categories/brakes`}>{ar ? "كل أجزاء الفرامل" : "All brake parts"}</Link>}
      {!brakes && current !== "brands/opel/mokka" && <Link href={`/${locale}/brands/opel/mokka`}>{ar ? "قطع غيار أوبل موكا" : "Opel Mokka parts"}</Link>}
    </nav>
  </section>;
}
