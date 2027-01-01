import Link from "next/link";
import type { Locale } from "@/lib/catalog";
import type { ModelPartLink } from "@/lib/model-part-links";
import type { modelBuyingEditorial } from "@/lib/model-buying-editorial";
import styles from "./seo-content.module.css";
export function ModelSearchContent({
  locale,
  make,
  model,
  name,
  total,
  years,
  categoryName,
  modelHref,
  buyingNote,
  partLinks = [],
  editorial,
}: {
  locale: Locale;
  make: string;
  model: string;
  name: string;
  total: number;
  years: number[];
  categoryName?: string;
  modelHref?: string;
  buyingNote?: string;
  partLinks?: ModelPartLink[];
  editorial?: ReturnType<typeof modelBuyingEditorial>;
}) {
  const ar = locale === "ar";
  const formatEgp = new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return (
    <section
      className={styles.content}
      aria-label={ar ? "دليل اختيار القطعة" : "Choosing a matching part"}
    >
      <h2>
        {categoryName
          ? (ar ? `دليل اختيار ${categoryName} ${name}` : `Choosing ${name} ${categoryName}`)
          : (ar ? `اختيار قطع غيار ${name}` : `Choosing ${name} spare parts`)}
      </h2>
      <p>
        {total
          ? ar
            ? `توجد ${total} نتيجة في الكتالوج مرتبطة بـ${categoryName ? `${categoryName} ` : "قطع غيار "}${name} في البحث الحالي. راجع رقم القطعة والموتور وأي استثناءات قبل الطلب.`
            : `The current catalog search has ${total} results for ${name} ${categoryName ?? "spare parts"}. Check part number, engine and any exclusions before ordering.`
          : ar
            ? "مفيش قطع منشورة مرتبطة بهذا الموديل حاليًا. تواصل معنا برقم القطعة وبيانات العربية للمراجعة؛ عدم وجود رابط توافق لا يعني أن القطعة مناسبة."
            : "No published parts are linked to this model yet. Send the part number and vehicle details for review; a missing compatibility record does not mean a part fits."}
      </p>
      {total === 0 && (
        <Link href={`/${locale}/request-part`} className={styles.emptyCta}>
          {ar ? `اطلب مراجعة قطعة غيار ${name}` : `Request a ${name} part review`}
          <span aria-hidden="true"> ↗</span>
        </Link>
      )}
      {buyingNote && (
        <section aria-label={ar ? "نصائح لموديل العربية" : "Model-specific buying advice"}>
          <h3>{ar ? `إيه اللي تراجعه قبل شراء قطع ${name}؟` : `What to check for ${name} parts`}</h3>
          <p>{buyingNote}</p>
        </section>
      )}
      {editorial && (
        <section aria-label={ar ? "دليل قطع الغيار الخاص بالموديل" : "Model-specific spare parts guide"}>
          <h3>{ar ? `دليل شراء قطع غيار ${name} في مصر` : `Buying ${name} spare parts in Egypt`}</h3>
          <p>{editorial.intro[locale]}</p>
          <h3>{ar ? "قبل ما تطلب القطعة" : "Before ordering a part"}</h3>
          <ol>
            {editorial.reviewSteps.map((step) => (
              <li key={step.en}>{step[locale]}</li>
            ))}
          </ol>
          <h3>{ar ? `أسئلة شائعة عن قطع غيار ${name}` : `Questions about ${name} parts`}</h3>
          {editorial.questions.map((item) => (
            <details key={item.question.en}>
              <summary>{item.question[locale]}</summary>
              <p>{item.answer[locale]}</p>
            </details>
          ))}
          <p>
            {ar
              ? "الأسعار المعروضة بالجنيه المصري وتتغير حسب المنتج. أسماء الموديلات والنتائج المسجلة لا تثبت توافق القطعة مع كل موتور أو سنة."
              : "Prices are listed in EGP and vary by product. Model names and catalog results do not establish compatibility with every engine or year."}
          </p>
        </section>
      )}
      {years.length > 0 && (
        <details>
          <summary>
            {ar ? "سنوات مسجلة لهذا الموديل" : "Recorded model years"}
          </summary>
          <p>{[...new Set(years)].sort((a, b) => a - b).join(" · ")}</p>
          <p>
            {ar
              ? "السنوات المسجلة ليست دليلًا على توافر كل القطع أو توافقها."
              : "Recorded years do not prove that every part is available or compatible."}
          </p>
        </details>
      )}
      {categoryName && (
        <>
          <h3>{ar ? `قبل شراء ${categoryName} للعربية دي` : `Before buying ${categoryName} for this vehicle`}</h3>
          <p>
            {ar
              ? "ابدأ برقم القطعة المكتوب على القطعة القديمة أو العبوة، وطابقه مع الرقم والماركة الموجودين في صفحة المنتج. راجع مكان تركيب القطعة (أمامي أو خلفي، يمين أو شمال) لو مناسب لنوعها، ومحتويات العبوة والعدد قبل مقارنة الأسعار."
              : "Start with the reference number on the old part or its packaging, and compare it with the product number and maker. Check the fitting position (front or rear, left or right) where relevant, as well as package contents and quantity before comparing prices."}
          </p>
          <p>
            {ar
              ? "المنتجات اللي ملهاش سنوات محددة في الكتالوج لا يعني تلقائيًا إنها تناسب كل موتور أو فئة. نتيجة البحث وموديل العربية مش بديل عن التحقق من رقم القطعة ومواصفات العربية."
              : "A product listed without specific model years does not automatically fit every engine or trim. Search results and the model name alone are not a substitute for checking the part number and exact vehicle configuration."}
          </p>
        </>
      )}
      {partLinks.length > 0 && (
        <nav
          className={styles.partGrid}
          aria-label={ar ? "أسعار وأرقام القطع المسجلة لهذا الموديل" : "Listed model part references and prices"}
        >
          <h3>
            {ar ? `قطع غيار ${name} بأرقامها وأسعارها` : `Browse ${name} parts by reference and price`}
          </h3>
          {partLinks.map((part) => (
            <Link href={part.href} key={part.href} className={styles.partCard} data-analytics="model_to_product">
              <span className={styles.partName}>{part.label}</span>
              <span className={styles.partMeta}>
                {ar ? "رقم القطعة" : "Part reference"}: {part.number}
              </span>
              {part.price !== undefined && (
                <span className={styles.partPrice}>
                  {formatEgp.format(part.price / 100)}
                  {part.originalPrice !== undefined && (
                    <del className={styles.partOriginalPrice}>
                      {formatEgp.format(part.originalPrice / 100)}
                    </del>
                  )}
                </span>
              )}
              <span className={styles.partAction}>
                {part.orderable
                  ? (ar ? "شوف التفاصيل واطلب" : "See details and order")
                  : (ar ? "شوف التفاصيل وراجع التوافق" : "View details and verify fitment")}
                <span aria-hidden="true"> ↗</span>
              </span>
            </Link>
          ))}
          <p className={styles.partDisclaimer}>
            {ar
              ? "الأسعار المعروضة بالجنيه المصري من الكتالوج الحالي، وقد تتغير. الروابط لقطع مسجلة للموديل؛ راجع الموتور والسنة ورقم القطعة قبل الطلب."
              : "EGP prices reflect current catalog listings and can change. These products have recorded model associations; confirm engine, year and part reference before ordering."}
          </p>
        </nav>
      )}
      <h3>{ar ? "إزاي أتأكد من التوافق؟" : "How can I confirm fitment?"}</h3>
      <p>
        {ar
          ? "طابق رقم الشركة المصنعة ورقم القطعة القديمة، ثم راجع سنة الصنع ومواصفات العربية. اطلب مراجعة إذا كانت البيانات ناقصة."
          : "Match the manufacturer part number and old part number, then check the vehicle year and configuration. Request a review when details are incomplete."}
      </p>
      <nav
        className={styles.links}
        aria-label={ar ? "أدلة ومساعدة" : "Guides and assistance"}
      >
        {categoryName && modelHref && (
          <Link href={modelHref}>
            {ar ? `كل قطع غيار ${name}` : `All ${name} spare parts`}
          </Link>
        )}
        <Link href={`/${locale}/guides/item-brand-and-country-of-origin`}>
          {ar ? "ماركة القطعة وبلد المنشأ" : "Part maker and country of origin"}
        </Link>
        <Link href={`/${locale}/guides/compare-spare-part-prices`}>
          {ar ? "مقارنة الأسعار" : "Compare part prices"}
        </Link>
        <Link href={`/${locale}/guides/oem-and-manufacturer-part-numbers`}>
          {ar ? "البحث برقم القطعة OEM" : "Search by OEM part reference"}
        </Link>
        {categoryName && /فرامل|brake/i.test(categoryName) && (
          <Link href={`/${locale}/guides/choose-brake-pads`}>
            {ar ? "دليل اختيار تيل الفرامل" : "Choosing brake pads"}
          </Link>
        )}
        {make === "opel" && ["grandland-x", "crossland-x"].includes(model) && (
          <Link href={`/${locale}/guides/opel-grandland-crossland-parts-prices`}>
            {ar ? "مقارنة أسعار وأرقام قطع جراند لاند وكروسلاند" : "Grandland and Crossland parts and prices"}
          </Link>
        )}
        {make === "chevrolet" && model === "captiva" && (
          <Link href={`/${locale}/guides/chevrolet-captiva-part-number-check`}>
            {ar ? "دليل أرقام قطع كابتيفا والأجيال" : "Captiva part numbers and generations"}
          </Link>
        )}
        {make === "opel" && model === "astra-h" && (
          <Link href={`/${locale}/guides/opel-astra-h-parts-check`}>
            {ar ? "دليل فلاتر وزيوت أسترا H" : "Astra H filters and fluids guide"}
          </Link>
        )}
        {make === "chevrolet" && model === "malibu" && (
          <Link href={`/${locale}/guides/chevrolet-malibu-parts-check`}>
            {ar ? "دليل عفشة وتبريد ماليبو" : "Malibu suspension and cooling guide"}
          </Link>
        )}
        {make === "opel" && model === "mokka" && (
          <Link href={`/${locale}/guides/opel-mokka-parts-check`}>
            {ar ? "دليل قطع غيار موكا والأسعار" : "Mokka spare-parts guide and prices"}
          </Link>
        )}
        {make === "opel" && model === "astra-j" && (
          <Link href={`/${locale}/guides/opel-astra-j-parts-check`}>
            {ar ? "دليل قطع غيار أسترا J والأسعار" : "Astra J spare-parts guide and prices"}
          </Link>
        )}
        {make === "opel" && model === "insignia-a" && (
          <Link href={`/${locale}/guides/opel-insignia-a-parts-check`}>
            {ar ? "دليل أرقام قطع إنسيجنيا A" : "Insignia A part references guide"}
          </Link>
        )}
        {make === "chevrolet" && model === "cruze" && (
          <Link href={`/${locale}/guides/chevrolet-cruze-parts-check`}>
            {ar ? "دليل اختيار قطع غيار كروز" : "Cruze parts buying guide"}
          </Link>
        )}
        <Link href={`/${locale}/guides/check-part-compatibility`}>
          {ar ? "دليل التوافق" : "Fitment guide"}
        </Link>
        <Link href={`/${locale}/guides/identify-vehicle-configuration`}>
          {ar ? "تحديد بيانات العربية" : "Identify your vehicle"}
        </Link>
        <Link href={`/${locale}/request-part`}>
          {ar ? "طلب مراجعة قطعة" : "Request a part review"}
        </Link>
        <Link href={`/${locale}/contact`}>
          {ar
            ? "استفسار عن الشحن والإرجاع والضمان"
            : "Delivery, returns and warranty questions"}
        </Link>
      </nav>
    </section>
  );
}
