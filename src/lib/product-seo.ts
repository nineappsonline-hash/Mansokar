import {
  merchantPriceReady,
  verifiedAvailability,
  verifiedCondition,
} from "./seo-policy";
import { countryOfOrigin } from "./product-specifications";
import { validGtin } from "./merchant-feed";
import { money, type Locale, type Product } from "./catalog";
import { productSnippetPrice } from "./public-product";

/** Additional catalog references are not automatically verified OEM identifiers. */
export function recordedPartReferences(p: Pick<Product, "partNumber" | "partNumbers">) {
  const seen = new Set<string>();
  seen.add(p.partNumber.trim().toLocaleLowerCase());
  return (p.partNumbers ?? [])
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter((value) => {
      const key = value.toLocaleLowerCase();
      if (!value || value.length > 100 || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 12);
}

/** Search result headline: preserve item, maker, car model and part number.
 * For overlong automatic headlines only, move model-year ranges to the
 * description/body instead of hiding the distinguishing part number.
 * Never rewrite merchant-authored titles here.
 */
export function productSerpTitle(
  baseTitle: string,
  storeName: string,
  manual = false,
) {
  const base = baseTitle.replace(/\s+/g, " ").trim();
  const suffix = storeName.trim();
  const titled = suffix ? `${base} | ${suffix}` : base;
  if (manual || titled.length <= 60) return titled;
  const noYearRanges = base.replace(/\s+(?:19|20)\d{2}\s*[–—-]\s*(?:19|20)\d{2}(?=\s*(?:[|،;,]|$))/g, "");
  if (noYearRanges !== base) {
    const withStore = suffix ? `${noYearRanges} | ${suffix}` : noYearRanges;
    if (withStore.length <= 60) return withStore;
  }
  // Use compact separators and a standard "with" abbreviation only when
  // they bring the generated title into the SERP budget. Keep the full
  // manufacturer, vehicle and part reference; merchant titles stay untouched.
  const compact = noYearRanges
    .replace(/\s+with\s+/gi, " w/")
    .replace(/\s+\|\s+/g, "|");
  if (compact.length <= 60) return compact;
  // Keep the first listed vehicle when an automatically generated headline
  // includes multiple car models. The full compatibility data stays visible.
  const titleParts = compact.split("|");
  if (titleParts.length >= 2 && titleParts[1].includes("; ")) {
    return [titleParts[0], titleParts[1].split("; ")[0], ...titleParts.slice(2)].join(" | ");
  }
  if (titleParts.length >= 2 && titleParts[0].includes("،")) {
    return [titleParts[0].split("،")[0].replace(/ (?:19|20)\d{2}–(?:19|20)\d{2}$/, ""), ...titleParts.slice(1)].join(" | ");
  }
  if (titleParts.length >= 3) {
    const vehiclePart = titleParts[1];
    if (vehiclePart.includes("،")) {
      const shorter = [titleParts[0], vehiclePart.split("،")[0], ...titleParts.slice(2)].join("|");
      if (shorter.length <= 60) return shorter;
    }
  }
  if (noYearRanges.length < base.length) return noYearRanges;
  // Only drop the store suffix if it would consume search-result title space;
  // product names and references remain intact.
  return base.length < titled.length ? base : titled;
}

/** Avoid cutting generated search snippets in the middle of a part reference
 * or word. Merchant-authored SEO descriptions are never rewritten. */
export function conciseSearchSnippet(value: string, limit = 155) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= limit) return normalized;
  const beforeLimit = normalized.slice(0, limit);
  const lastSpace = beforeLimit.lastIndexOf(" ");
  return (lastSpace >= limit - 22 ? beforeLimit.slice(0, lastSpace) : beforeLimit)
    .replace(/[\s.,،;:؛-]+$/g, "")
    .trimEnd();
}

export function productSearchCopy(p: Product, locale: Locale) {
  const merchantDescription = p.seo?.description?.[locale]?.trim();
  const price = productSnippetPrice(p, locale);
  const generatedDescription = locale === "ar"
    ? `${p.name.ar} من ${p.manufacturer}، رقم القطعة ${p.partNumber}.${price} راجع سنة الصنع والموتور والتوافق قبل الطلب. ${p.description.ar}`
    : `${p.name.en} by ${p.manufacturer}, part ${p.partNumber}.${price} Check vehicle year, engine and compatibility before ordering. ${p.description.en}`;
  return {
    title: p.seo?.title?.[locale]?.trim() ||
      `${p.name[locale]} | ${p.manufacturer} | ${p.partNumber}`,
    description: merchantDescription || conciseSearchSnippet(generatedDescription),
  };
}

export function productStructuredData(
  p: Product,
  locale: Locale,
  base: string,
  images: string[],
  shippingDetails: Record<string, unknown>[] = [],
) {
  if (p.demo || p.status !== "published") return null;
  const url = new URL(`/${locale}/products/${p.slug}`, base).href;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    url,
    name: p.name[locale],
    description: p.description[locale],
    sku: p.sku,
    ...(p.partNumber?.trim() && !/^MOPC-MS-/i.test(p.partNumber) ? { mpn: p.partNumber } : {}),
    ...(p.specs?.gtin && validGtin(p.specs.gtin)
      ? { [`gtin${p.specs.gtin.length}`]: p.specs.gtin }
      : {}),
    ...(/^أصلي$/u.test(p.manufacturer.trim())
      ? {}
      : {
          brand: { "@type": "Brand", name: p.manufacturer },
          manufacturer: { "@type": "Organization", name: p.manufacturer },
        }),
    ...(images.length
      ? { image: images.map((src) => new URL(src, base).href) }
      : {}),
    ...((countryOfOrigin(p.specs.country_of_origin) ||
      recordedPartReferences(p).length)
      ? {
          additionalProperty: [
            ...(countryOfOrigin(p.specs.country_of_origin)
              ? [{
                  "@type": "PropertyValue",
                  name: "Country of origin",
                  value: countryOfOrigin(p.specs.country_of_origin),
                }]
              : []),
            ...recordedPartReferences(p).map((value) => ({
              "@type": "PropertyValue",
              name: "Additional recorded part reference",
              value,
            })),
          ],
        }
      : {}),
    // A published catalog entry may be visible but not available to order.
    // Only advertise a purchasable Offer when checkout is actually enabled.
    offers: p.orderable && merchantPriceReady(p)
      ? {
          "@type": "Offer",
          url,
          priceCurrency: "EGP",
          price: ((p.sale ?? p.price) / 100).toFixed(2),
          ...(shippingDetails.length ? { shippingDetails } : {}),
          // The published MOPC return policy allows 14 days for standard
          // returns, with separate protections for defective products.
          // Link to the full terms instead of inventing method or shipping fees.
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "EG",
            returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
            merchantReturnDays: 14,
            merchantReturnLink: new URL(`/${locale}/policies/returns`, base).href,
          },
          // Orderability alone does not prove physical stock availability.
          ...(verifiedCondition(p)
            ? { itemCondition: verifiedCondition(p) }
            : {}),
          ...(verifiedAvailability(p)
            ? { availability: verifiedAvailability(p) }
            : {}),
        }
      : undefined,
  };
}

export function productAnswers(p: Product, locale: Locale) {
  const ar = locale === "ar";
  const restrictions = p.specs[`fitment_notes_${locale}`];
  const brandUnknown = p.manufacturer.trim() === "أصلي";
  const months = Number(p.specs.warranty_months);
  const validPrice = Number.isSafeInteger(p.sale ?? p.price) && (p.sale ?? p.price) > 0;
  const recordedWarranty =
    Number.isInteger(months) && months > 0 && months <= 600
      ? ar
        ? `مدة الضمان المسجلة ${months} ${months === 1 ? "شهر" : "شهور"}. `
        : `The recorded warranty period is ${months} ${months === 1 ? "month" : "months"}. `
      : "";
  return [
    {
      question: ar ? `سعر ${p.name.ar} كام؟` : `How much is ${p.name.en}?`,
      answer: ar
        ? validPrice
          ? `السعر المعروض ${money(p.sale ?? p.price, locale)}. تكلفة التوصيل بتتحدد حسب المحافظة وبتظهر وقت تأكيد الطلب.`
          : "السعر غير متاح حاليًا للقطعة دي. اطلب تأكيد السعر قبل الشراء، وتكلفة التوصيل بتتحدد حسب المحافظة وقت الطلب."
        : validPrice
          ? `The displayed price is ${money(p.sale ?? p.price, locale)}. Delivery charges depend on your area and are shown when ordering.`
          : "A valid price is not currently listed for this part. Request a price confirmation before ordering; delivery charges depend on your area.",
    },
    {
      question: ar
        ? "هل القطعة أصلية وإيه شروط ضمانها؟"
        : "Is this a genuine part, and what warranty applies?",
      answer: ar
        ? `راجع ماركة القطعة ورقمها وصور العبوة أو مستند المورد لو متاح لتأكيد المصدر، لأن اسم الماركة أو وصف «أصلي» لوحده مش إثبات. ${recordedWarranty}راجع شروط الضمان المكتوبة للمنتج أو اسألنا عن تفاصيلها قبل الشراء واحتفظ بالفاتورة.`
        : `Check the item brand, part number and any available packaging or supplier documentation to confirm its source; a brand name or “genuine” label alone does not prove authenticity. ${recordedWarranty}Review the product-specific warranty terms or ask us to confirm them before ordering, and keep the invoice.`,
    },
    {
      question: ar
        ? "إزاي أتأكد إن القطعة تناسب عربيتي؟"
        : "How do I check whether this part fits my car?",
      answer: ar
        ? `راجع رقم القطعة ${p.partNumber}، واختار عربيتك بسنة الصنع والموتور للتحقق من التوافق. اسم الموديل لوحده مش كفاية. لو التوافق غير مؤكد، اطلب مراجعة قبل الشراء.`
        : `Check part number ${p.partNumber} and select your car's year and engine to check compatibility. The model name alone is insufficient. Request a review before buying if compatibility is unconfirmed.`,
    },
    ...(restrictions
      ? [
          {
            question: ar
              ? "هل في قيود أو استثناءات للتوافق؟"
              : "Are there compatibility restrictions or exclusions?",
            answer: restrictions,
          },
        ]
      : []),
    {
      question: ar
        ? "ماركة القطعة وبلد المنشأ إيه؟"
        : "What are the item brand and country of origin?",
      answer: ar
        ? `${brandUnknown ? "مكتوب «أصلي» لما اسم الشركة المصنعة مش متسجل؛ اسألنا لو محتاج تعرف الشركة." : `ماركة القطعة: ${p.manufacturer}.`} بلد المنشأ: ${countryOfOrigin(p.specs.country_of_origin) || "مش موضح؛ اسألنا قبل الشراء"}. «أصلي» وصف للقطعة، مش اسم بلد تصنيعها.`
        : `${brandUnknown ? "The brand field shows “أصلي” (“Genuine”) because the maker’s name is not recorded; contact us if you need it confirmed." : `Item brand: ${p.manufacturer}.`} Country of origin: ${countryOfOrigin(p.specs.country_of_origin) || "not specified; request confirmation before buying"}. Genuine describes the part, not its manufacturing country.`,
    },
    {
      question: ar
        ? "هل أقدر أشتري القطعة بالتقسيط أو بالكريدت كارد؟"
        : "Can I buy this part in installments or with a credit card?",
      answer: ar
        ? "راجع طرق الدفع المعروضة وقت تأكيد الطلب. دليل التقسيط يشرح خيارات مثل Valu وSuhoola وContact وKlivvr وAman؛ ذكر الشركة لا يؤكد تفعيلها لهذا الطلب. الأهلية والتكلفة والموافقة يحددها مقدم الخدمة."
        : "Check the payment methods shown at checkout. The installments guide explains options such as Valu, Suhoola, Contact, Klivvr and Aman; naming a provider does not confirm it is enabled for this order. Eligibility, costs and approval depend on the provider.",
    },
  ];
}
