import { governorates, type ShippingArea } from "./shipping";

/** Only publish delivery methods that are configured for every Egyptian
 * governorate. Google Search currently does not support EG addressRegion in
 * DefinedRegion; national maxima and exact national rates must be truthful.
 */
export type MerchantShippingArea = ShippingArea & {
  enabled: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
};

export function verifiedMerchantShippingDetails(
  rates: MerchantShippingArea[],
  now = new Date(),
) {
  const valid = rates.filter((area) => {
    if (!area.enabled || !Number.isSafeInteger(area.amount) || area.amount < 0)
      return false;
    if (area.starts_at && new Date(area.starts_at) > now) return false;
    if (area.ends_at && new Date(area.ends_at) <= now) return false;
    return true;
  });
  const isNational = (service: "standard" | "express") => {
    const records = valid.filter((r) => r.service_type === service);
    return governorates.length === records.length &&
      governorates.every((g) => records.filter((r) => r.governorate === g.en).length === 1);
  };
  const eligible = (service: "standard" | "express") =>
    isNational(service) ? valid.filter((r) => r.service_type === service) : [];

  const standard = eligible("standard");
  const express = eligible("express");

  const details: Record<string, unknown>[] = [];
  if (standard.length && standard.every((r) =>
    r.delivery_min_hours === 48 && r.delivery_max_hours === 120 && r.business_days === true)) {
    const amounts = standard.map((r) => r.amount);
    const min = Math.min(...amounts);
    const max = Math.max(...amounts);
    details.push({
      "@type": "OfferShippingDetails",
      name: "Standard shipping (2–5 business days; price depends on governorate)",
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "EG" },
      shippingRate: {
        "@type": "MonetaryAmount", currency: "EGP",
        // Google accepts maxValue for varying costs. minValue preserves the
        // real observed range, never falsely claiming one rate nationwide.
        minValue: (min / 100).toFixed(2),
        maxValue: (max / 100).toFixed(2),
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        // Store policy excludes Fridays and official holidays from standard
        // shipping workdays; schema dayOfWeek reflects regular weekdays.
        businessDays: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["https://schema.org/Saturday", "https://schema.org/Sunday",
            "https://schema.org/Monday", "https://schema.org/Tuesday",
            "https://schema.org/Wednesday", "https://schema.org/Thursday"],
        },
        transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 5, unitCode: "DAY" },
      },
    });
  }

  if (express.length &&
    express.every((r) => r.amount === express[0].amount &&
      r.business_days === false && r.delivery_max_hours === 48)) {
    details.push({
      "@type": "OfferShippingDetails",
      name: "Express shipping (within 48 hours)",
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "EG" },
      shippingRate: {
        "@type": "MonetaryAmount", currency: "EGP",
        value: (express[0].amount / 100).toFixed(2),
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
      },
    });
  }
  return details;
}
