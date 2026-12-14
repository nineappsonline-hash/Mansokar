import { egyptPartName, arabicVehicle, localizedCatalogItem } from "./egypt-search";
import {
  productCardVehicles,
  type CardCarCatalog,
} from "./product-card-vehicles";
import { money, type Product, type Text } from "./catalog";
import { countryOfOrigin } from "./product-specifications";
import { readApplications } from "./product-applications";
export type CarContext = {
  modelId: string;
  make: string;
  model: string;
  year?: number;
  name: Text;
};
export function publicProductSlug(
  p: Pick<Product, "id" | "name" | "manufacturer"> & {
    slug?: string;
    specs?: Record<string, string>;
  },
) {
  for (const slug of [p.specs?.public_slug, p.slug])
    if (slug && publicProductId(slug) === p.id && /^[-a-z0-9]+$/i.test(slug))
      return slug;
  const stem = `${p.name.en} ${p.manufacturer}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70)
    .replace(/-$/, "");
  return `${stem || "spare-part"}-p-${p.id}`;
}
export function publicProductId(slug: string) {
  const match = slug.match(/-p-([0-9a-f]{8}-[0-9a-f-]{27}|demo-\d+)$/i);
  return match?.[1];
}
export function carContext(
  input: { make?: string; model?: string; year?: string | number },
  models: { id: string; brand: string; slug: string; name: Text }[],
  brands: { slug: string; name: string; ar: string }[],
): CarContext | undefined {
  const model = models.find(
      (m) => m.brand === input.make && m.slug === input.model,
    ),
    brand = brands.find((b) => b.slug === input.make);
  if (!model || !brand) return;
  const year = input.year ? Number(input.year) : undefined;
  if (
    year !== undefined &&
    (!Number.isInteger(year) || year < 1950 || year > 2100)
  )
    return;
  return {
    modelId: model.id,
    make: brand.slug,
    model: model.slug,
    year,
    name: {
      ar: `${brand.ar} ${model.name.ar}${year ? " " + year : ""}`,
      en: `${brand.name} ${model.name.en}${year ? " " + year : ""}`,
    },
  };
}
/** Only include actual catalog prices in automatically generated search copy.
 * Never display a zero/invalid amount as an advertised checkout price. */
export function productSnippetPrice(p: Pick<Product, "price" | "sale">, locale: "ar" | "en") {
  const price = p.sale ?? p.price;
  if (!Number.isSafeInteger(price) || price <= 0) return "";
  return locale === "ar"
    ? ` السعر المعروض ${money(price, locale)}.`
    : ` Displayed price ${money(price, locale)}.`;
}
export function publicProduct(
  p: Product,
  context?: CarContext,
  verified = false,
  catalog?: CardCarCatalog,
): Product {
  p = localizedCatalogItem(p);
  if (!p.demo && p.name.ar) p = { ...p, name: { ...p.name, ar: egyptPartName(p) } };
  const matches =
    context &&
    (verified ||
      readApplications(p.specs).some(
        (a) =>
          a.model_id === context.modelId &&
          (!context.year || !a.years.length || a.years.includes(context.year)),
      ));
  const name = matches
    ? {
        ar: `${p.name.ar} · ${context.name.ar}`,
        en: `${p.name.en} · ${context.name.en}`,
      }
    : p.name;
  // Only the current model's individual years may appear in public copy.
  const modelYears =
    matches && !context.year
      ? readApplications(p.specs).find((a) => a.model_id === context.modelId)
          ?.years || []
      : [];
  const compatibility = {
    ar: modelYears.length
      ? ` متوافق مع ${[...modelYears]
          .sort((a, b) => a - b)
          .map((y) => `${context!.name.ar} ${y}`)
          .join("، ")}.`
      : "",
    en: modelYears.length
      ? ` Compatible with ${[...modelYears]
          .sort((a, b) => a - b)
          .map((y) => `${context!.name.en} ${y}`)
          .join(", ")}.`
      : "",
  };
  const description =
    p.demo && !matches
      ? {
          ar: "منتج تجريبي للاختبار بس. المواصفات والأسعار دي مش عرض بيع حقيقي.",
          en: "Fictional demonstration product. Specifications and prices are test data, not a real offering.",
        }
      : {
          ar: `${name.ar} من ${p.manufacturer}. رقم القطعة ${p.partNumber}. راجع رقم القطعة ومواصفات العربية قبل الطلب.${compatibility.ar}`,
          en: `${name.en} by ${p.manufacturer}. Part number ${p.partNumber}. Check the part number and vehicle configuration before ordering.${compatibility.en}`,
        };
  const projected: Product = {
    id: p.id,
    sku: p.sku,
    slug: publicProductSlug(p),
    name,
    description,
    manufacturer: p.manufacturer,
    category: p.category,
    family: p.family,
    type: p.type,
    price: p.price,
    sale: p.sale,
    partNumber: p.partNumber,
    partNumbers: p.partNumbers,
    demo: p.demo,
    orderable: p.orderable,
    status: p.status,
    specs: {
      ...Object.fromEntries(
        Object.entries(p.specs || {}).filter(
          ([key]) =>
            !key.startsWith("car_years:") &&
            !key.startsWith("seo_") &&
            key !== "public_slug",
        ),
      ),
      country_of_origin: countryOfOrigin(p.specs?.country_of_origin),
    },
    warranty: p.warranty,
    policy_refs: p.policy_refs,
    condition: p.condition,
    seo:
      p.seo?.manual && !context
        ? { ...p.seo }
        : {
            title: {
              ar: `${name.ar} | ${p.manufacturer} | ${p.partNumber} في مصر`.slice(
                0,
                200,
              ),
              en: `${name.en} | ${p.manufacturer} | ${p.partNumber} in Egypt`.slice(
                0,
                200,
              ),
            },
            description,
          },
  };
  if (catalog && !p.demo) {
    for (const locale of ["ar", "en"] as const) {
      const cars = productCardVehicles(
        p,
        catalog,
        locale,
        context,
        Boolean(matches),
      );
      const internal = /^MOPC-MS-/i.test(p.partNumber);
      const priceAr = productSnippetPrice(p, "ar").replace(/السعر المعروض\s+EGP\s*([0-9,.]+)\.$/, "السعر $1 جنيه.");
      const refAr = internal ? "" : ` رقم القطعة ${p.partNumber}.`;
      if (!cars.length) {
        if (!p.seo?.manual && projected.seo?.title && projected.seo.description) {
          projected.seo.title[locale] = [name[locale], p.manufacturer, internal ? "" : p.partNumber].filter(Boolean).join(" | ");
          projected.seo.description[locale] = locale === "ar"
            ? `${name.ar} من ${p.manufacturer} في مصر.${refAr}${priceAr} راجع المواصفات والتوافق مع موديل عربيتك قبل الطلب.`
            : `${name.en} by ${p.manufacturer} in Egypt.${internal ? "" : " Part " + p.partNumber + "."}${productSnippetPrice(p, locale)} Check fitment before ordering.`;
        }
        continue;
      }
      if (locale === "ar") for (const car of cars) car.name = arabicVehicle(car.name);
      const vehicleText = cars
        .map((car) => `${car.name}${car.years ? ` ${car.years}` : ""}`)
        .join(locale === "ar" ? "، " : "; ");
      const part = cars.length === 1 && p.name.ar.endsWith(" " + cars[0].name.split(" ").at(-1))
        ? p.name.ar.slice(0, p.name.ar.lastIndexOf(" ")) : p.name.ar;
      const automaticTitle = locale === "ar"
        ? `${part} ${vehicleText} | ${p.manufacturer}${internal ? "" : " | " + p.partNumber}`
        : `${p.name.en} ${p.manufacturer} | ${vehicleText}${internal ? "" : " | " + p.partNumber}`;
      const manualTitle =
        p.seo?.manual && !context ? p.seo.title?.[locale]?.trim() : undefined;
      const title = manualTitle
        ? cars.every(
            (car) =>
              manualTitle.includes(car.name) &&
              (!car.years || manualTitle.includes(car.years)),
          )
          ? manualTitle
          : `${manualTitle} | ${vehicleText}`
        : automaticTitle;
      const automaticDescription =
        locale === "ar"
          ? `${p.name.ar} من ${p.manufacturer}.${refAr}${priceAr} الموديلات في مصر تشمل ${vehicleText}. راجع سنة الصنع والموتور قبل الطلب.`
          : `${p.name.en} by ${p.manufacturer} for ${vehicleText}.${internal ? "" : " Part number " + p.partNumber + "."}${productSnippetPrice(p, locale)} Check the part number and compatibility before purchasing from MOPC in Egypt.`;
      const manualDescription =
        p.seo?.manual && !context
          ? p.seo.description?.[locale]?.trim()
          : undefined;
      const description = manualDescription
        ? `${manualDescription} ${locale === "ar" ? "العربيات المناسبة للقطعة:" : "Fits"} ${vehicleText}.`
        : automaticDescription;
      projected.description[locale] = description;
      projected.seo ??= {};
      projected.seo.title = { ...projected.seo.title, [locale]: title } as Text;
      // Keep the complete compatibility description visible to shoppers.
      // For a single vehicle family, use a concise independent SERP snippet.
      // Never rewrite merchant-authored metadata or hide multi-car fitments.
      const searchDescription =
        !manualDescription && cars.length === 1
          ? locale === "ar"
            ? `${part} ${vehicleText} من ${p.manufacturer}.${refAr}${priceAr} راجع سنة الصنع والموتور قبل الشراء في مصر.`
            : `${p.name.en} by ${p.manufacturer} for ${vehicleText}.${internal ? "" : " Part " + p.partNumber + "."}${productSnippetPrice(p, locale)} Check compatibility before ordering.`
          : description;
      const shortAr = `${part} من ${p.manufacturer}.${refAr}${priceAr} ${vehicleText}.`;
      const compactAr = shortAr.length <= 155 ? shortAr
        : `${part} من ${p.manufacturer}.${refAr}${priceAr} ${cars[0].name} ${cars[0].years}${cars.length > 1 ? " وموديلات أخرى" : ""}.`;
      const shortEn = `${p.name.en} by ${p.manufacturer}.${internal ? "" : " Part " + p.partNumber + "."}${productSnippetPrice(p, "en")} ${vehicleText}.`;
      const compactEn = shortEn.length <= 155 ? shortEn
        : `${p.name.en} by ${p.manufacturer}.${internal ? "" : " Part " + p.partNumber + "."}${productSnippetPrice(p, "en")} ${cars[0].name}${cars[0].years ? " " + cars[0].years : ""}${cars.length > 1 ? " and other models" : ""}.`;
      projected.seo.description = {
        ...projected.seo.description,
        [locale]: !manualDescription && searchDescription.length > 155
          ? (locale === "ar" ? compactAr : compactEn)
          : searchDescription,
      } as Text;
    }
  }
  return projected;
}
export function productContextHref(
  locale: string,
  slug: string,
  context?: CarContext,
) {
  const query = context
    ? new URLSearchParams({
        make: context.make,
        model: context.model,
        ...(context.year ? { year: String(context.year) } : {}),
      }).toString()
    : "";
  return `/${locale}/products/${slug}${query ? "?" + query : ""}`;
}
