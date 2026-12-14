import type { Locale, Product } from "./catalog";
import { normalize } from "./catalog";
import { readApplications } from "./product-applications";
import { eligibleProduct } from "./seo-policy";
import { isDuplicateProductAlias } from "./duplicate-product-aliases";

export function egyptianSearch(input: string) {
  return input.trim().replace(/\s+/g, " ")
    .replace(/(^|\s)(?:لقم فرامل|تيل بريك|brake pads?)(?=\s|$)/gi,"$1تيل فرامل")
    .replace(/(^|\s)(?:ديسكات فرامل|ديسك فرامل|طنبورة فرامل|طنبوره فرامل)(?=\s|$)/g,"$1طنابير")
    .replace(/(^|\s)فلتر هوا(?=\s|$)/g,"$1فلتر هواء")
    .replace(/(^|\s)(?:بوبينة|بوبينه|كويل إشعال|كويل اشعال|كويل)(?=\s|$)/g,"$1موبينة")
    .replace(/(^|\s)(?:طرمب[هة]|طلمب[هة]) (?:مي[هة]|مياه)(?=\s|$)/g,"$1طلمبة مياه")
    .replace(/(^|\s)طرمب[هة] بنزين(?=\s|$)/g,"$1طلمبة بنزين")
    .replace(/(^|\s)(?:صوفة زيت|صوفه زيت|اويلسيل)(?=\s|$)/g,"$1اويل سيل")
    .replace(/(^|\s)بوجيه(?:ات)? موتور(?=\s|$)/g,"$1بوجيهات");
}

export function photoLabel(p: Product, locale: Locale, stored?: string, vehicle?: string) {
  const alt = stored?.trim() || "";
  const name = p.name[locale].trim();
  const ref = /^MOPC-MS-/i.test(p.partNumber) ? "" : p.partNumber.trim();
  const usable = alt.length > 5 && !/^(?:صورة(?: المنتج)?|product (?:photo|image)|image|https?:\/\/.*|.*\.(?:jpe?g|png|webp))$/i.test(alt)
    && (locale === "ar" ? /[ء-ي]/.test(alt) : !/[ء-ي]/.test(alt));
  if (usable && ![name,p.partNumber,p.manufacturer].some(x=>normalize(x)===normalize(alt))) return alt;
  let label = name;
  for (const value of [vehicle,p.manufacturer,ref]) {
    if (value && !normalize(label).includes(normalize(value))) label += " · " + value;
  }
  return label;
}

export function sameModelParts(p: Product, pool: Product[], modelId: string, locale: Locale) {
  const fit = readApplications(p.specs).find(a => a.model_id === modelId);
  if (!fit) return [];
  return pool.filter(other => {
    if (other.id === p.id || other.category !== p.category || isDuplicateProductAlias(other.id)
      || !eligibleProduct(other, locale)) return false;
    const match = readApplications(other.specs).find(a => a.model_id === modelId);
    return match && (!fit.years.length || !match.years.length || match.years.some(y => fit.years.includes(y)));
  }).slice(0, 4);
}
