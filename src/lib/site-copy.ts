import type { Locale } from "./catalog";

// Search copy is separate from promotional hero text so campaigns cannot replace it.
export const siteCopy = {
  ar: {
    name: "موبِك",
    heading: "قطع غيار سيارات في مصر حسب الماركة والموديل",
    description:
      "دور على قطع غيار أوبل وشيفروليه وإم جي MG برقم القطعة أو موديل عربيتك. قارن الأسعار بالجنيه واطلب أونلاين مع الدفع عند الاستلام والتوصيل لأي مكان في مصر.",
  },
  en: {
    name: "MOPC",
    heading: "Car Spare Parts in Egypt by Make and Model",
    description:
      "Find Opel, Chevrolet and MG parts by model or part number. Compare prices in EGP and order online with cash on delivery across Egypt.",
  },
} satisfies Record<
  Locale,
  { name: string; heading: string; description: string }
>;

/** Consistent public shipping wording, including merchant-authored policy copy. */
export function deliveryWording(text: string, locale: Locale): string {
  if (locale === "ar") return text
    .replace(/الشحن والتوصيل داخل مصر/g, "توصيل لأي مكان في مصر")
    .replace(/(?:ال)?(?:شحن|توصيل) داخل مصر/g, "توصيل لأي مكان في مصر")
    .replace(/(?:ال)?شحن لكل محافظات مصر/g, "توصيل لأي مكان في مصر")
    .replace(/إلى أي مكان داخل جمهورية مصر العربية/g, "لأي مكان في مصر");
  return text.replace(/\bDelivery (?:in|across) Egypt\b/gi, "Delivery anywhere in Egypt");
}
