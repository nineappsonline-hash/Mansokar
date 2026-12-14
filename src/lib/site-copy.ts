import type { Locale } from "./catalog";

// Search copy is separate from promotional hero text so campaigns cannot replace it.
export const siteCopy = {
  ar: {
    name: "موبِك",
    heading: "قطع غيار سيارات في مصر حسب الماركة والموديل",
    description:
      "دور على قطع غيار أوبل وشيفروليه وإم جي MG برقم القطعة أو موديل عربيتك. قارن الأسعار بالجنيه واطلب أونلاين مع الدفع عند الاستلام والشحن لأي مكان في مصر.",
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
