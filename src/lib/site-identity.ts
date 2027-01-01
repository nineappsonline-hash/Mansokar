import { cleanStoreSupport, type StoreSupport } from "./store-contact";
import { siteCopy } from "./site-copy";
import type { Locale } from "./catalog";

export function siteIdentity(
  base: string,
  name: string,
  locale: Locale = name === "موبِك" ? "ar" : "en",
  support?: StoreSupport,
) {
  const origin = new URL(base).origin;
  const copy = siteCopy[locale];
  const verified = cleanStoreSupport(support);
  const profiles = [verified.facebook, verified.instagram].filter(Boolean);
  const alternateName = locale === "ar" ? siteCopy.en.name : siteCopy.ar.name;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        areaServed: { "@type": "Country", name: "Egypt" },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "EG",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: 14,
          merchantReturnLink: `${origin}/${locale}/policies/returns`,
        },
        ...(profiles.length ? { sameAs: profiles } : {}),
        ...(verified.phone ? { telephone: verified.phone } : {}),
        ...(verified.email ? { email: verified.email } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          url: `${origin}/${locale}/contact`,
          availableLanguage: ["Arabic", "English"],
        },
        "@id": `${origin}/#organization`,
        name,
        alternateName,
        description: copy.description,
        logo: `${origin}/images/mopc/logo.png`,
        url: origin,
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name,
        alternateName,
        description: copy.description,
        url: origin,
        inLanguage: ["ar-EG", "en-EG"],
        publisher: { "@id": `${origin}/#organization` },
      },
    ],
  };
}
