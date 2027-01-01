import { test } from "node:test";
import assert from "node:assert/strict";
import { demoProducts } from "../src/lib/catalog";
import { governorates } from "../src/lib/shipping";
import { verifiedMerchantShippingDetails, type MerchantShippingArea } from "../src/lib/merchant-shipping";
import {
  productAnswers,
  productSearchCopy,
  productSerpTitle,
  productStructuredData,
  recordedPartReferences,
  conciseSearchSnippet,
} from "../src/lib/product-seo";

const p = {
  ...demoProducts[0],
  demo: false,
  price: 20000,
  sale: 12500,
  cost: 9000,
  specs: { country_of_origin: "Germany" },
};

test("public product projection exposes one car context and no other-car metadata or private fields", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const raw = {
    ...p,
    description: { ar: "أسترا وكروز", en: "Astra and Cruze" },
    seo: { title: { ar: "أسترا وكروز", en: "Astra and Cruze" } },
    specs: {
      "car_years:opel-astra": "2020",
      "car_years:chevrolet-cruze": "2021",
      country_of_origin: "Germany",
    },
  };
  const scoped = publicProduct(raw, {
    modelId: "opel-astra",
    make: "opel",
    model: "astra",
    year: 2020,
    name: { ar: "أوبل أسترا 2020", en: "Opel Astra 2020" },
  });
  assert.match(scoped.name.en, /Opel Astra 2020/);
  assert.ok(!JSON.stringify(scoped).includes("Cruze"));
  assert.ok(!JSON.stringify(scoped).includes("car_years"));
  assert.ok(!JSON.stringify(scoped).includes('"cost"'));
  assert.ok(!JSON.stringify(publicProduct(raw)).includes("Astra and Cruze"));
});

test("multiple model-year selections preserve independent years and unrelated product specifications", async () => {
  const { readApplications, applicationSpecs } =
    await import("../src/lib/product-applications");
  const specs = applicationSpecs(
    { country_of_origin: "Germany", "car_years:old-model": "2020" },
    [
      { model_id: "opel-astra", years: [2022, 2020, 2020] },
      { model_id: "mg-5", years: [2021] },
    ],
  );
  assert.deepEqual(readApplications(specs), [
    { model_id: "opel-astra", years: [2020, 2022] },
    { model_id: "mg-5", years: [2021] },
  ]);
  assert.equal(specs.country_of_origin, "Germany");
  assert.equal(specs["car_years:old-model"], undefined);
  assert.deepEqual(applicationSpecs(specs, []), {
    country_of_origin: "Germany",
  });
});

test("automatic product content uses selected vehicle facts and preserves existing URLs", async () => {
  const { automaticProduct } = await import("../src/lib/product-automation");
  const input = {
    name: { ar: "فلتر زيت", en: "Oil filter" },
    manufacturer: "Bosch",
    partNumber: "ABC-123",
    vehicles: [{ name: { ar: "أوبل أسترا 2021", en: "Opel Astra 2021" } }],
    months: 12,
    sku: "MS-1234567890ABCDEF",
  };
  const result = automaticProduct(input);
  assert.match(result.slug, /oil-filter-bosch/);
  assert.match(result.description.ar, /أوبل أسترا 2021/);
  assert.match(result.description.en, /Bosch.*Opel Astra 2021/);
  assert.match(result.warranty!.en, /12-month/);
  assert.equal(automaticProduct({ ...input, months: null }).warranty, null);
  assert.equal(
    automaticProduct({ ...input, slug: "existing-url" }).slug,
    "existing-url",
  );
  assert.ok(result.slug.length <= 150);
  assert.ok(result.seo.title.en.includes("Egypt"));
  assert.ok(!JSON.stringify(result).includes("InStock"));
});

test("each SKU has localized metadata and merchant overrides", () => {
  for (const locale of ["ar", "en"] as const) {
    const copy = productSearchCopy(p, locale);
    assert.ok(copy.title.includes(p.partNumber));
    assert.ok(copy.title.includes(p.name[locale]));
    assert.ok(copy.description.includes(p.manufacturer));
  }
  assert.equal(
    productSearchCopy(
      { ...p, seo: { title: { ar: "عنوان مخصص", en: "Custom title" } } },
      "en",
    ).title,
    "Custom title",
  );
});

test("missing or invalid catalog prices never leak as zero-price SEO claims", () => {
  for (const locale of ["ar", "en"] as const) {
    const missingPrice = { ...p, price: 0, sale: null, seo: undefined };
    const snippet = productSearchCopy(missingPrice, locale).description;
    const answer = productAnswers(missingPrice, locale)[0].answer;
    assert.ok(snippet.includes(p.partNumber));
    assert.ok(!/0(?:\\.00)?\\s*(?:EGP|جنيه)|(?:EGP|جنيه)\\s*0(?:\\.00)?/i.test(snippet), snippet);
    assert.ok(!/0(?:\\.00)?\\s*(?:EGP|جنيه)|(?:EGP|جنيه)\\s*0(?:\\.00)?/i.test(answer), answer);
    assert.match(answer, locale === "ar" ? /السعر غير متاح/ : /price is not currently listed/);
  }
});

test("generated long product titles retain maker, model and reference within 60 characters", () => {
  const examples = [
    ["Rear Crankshaft Seal with Housing GM | Chevrolet Captiva | 24563770", ["GM", "Chevrolet Captiva", "24563770"]],
    ["خرطوم هواء تربو بالحساس 1.4 AVORTEX | أوبل استرا j | 392000871", ["AVORTEX", "أوبل استرا j", "392000871"]],
  ] as const;
  for (const [input, essentials] of examples) {
    const title = productSerpTitle(input, "موبِك");
    assert.ok(title.length <= 60, title);
    for (const essential of essentials) assert.ok(title.includes(essential), title);
  }
  const manual = "A long merchant-authored product title which must remain unchanged";
  assert.equal(productSerpTitle(manual, "MOPC", true), `${manual} | MOPC`);
});

test("long automatic multi-model titles keep a readable first vehicle and part reference", () => {
  const title = productSerpTitle(
    "اويل سيل كرنك امامي 1.4 BGA | أوبل Insignia A، أوبل استرا j | OS1360",
    "موبِك",
  );
  assert.ok(title.length <= 60, title);
  assert.ok(title.includes("BGA"), title);
  assert.ok(title.includes("أوبل Insignia A"), title);
  assert.ok(title.includes("OS1360"), title);
});

test("one-model product SERP description stays concise while full fitment remains visible", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const product = {
    ...p,
    name: { ar: "اويل سيل كرنك خلفي بالقاعدة", en: "Rear Crankshaft Seal with Housing" },
    manufacturer: "GM",
    partNumber: "24563770",
    specs: { "car_years:captiva": "2019,2020,2021,2022,2023" },
  };
  const catalog = {
    brands: [{ slug: "chevrolet", name: "Chevrolet", ar: "شيفروليه" }],
    models: [{ id: "captiva", brand: "chevrolet", slug: "captiva", name: { ar: "كابتيفا", en: "Captiva" } }],
  };
  const result = publicProduct(product, undefined, false, catalog);
  const seo = productSearchCopy(result, "en").description;
  assert.ok(seo.length <= 155, seo);
  assert.ok(seo.includes("24563770"));
  assert.ok(seo.includes("Captiva"));
  assert.ok(result.description.en.includes("2019"));
  assert.ok(result.description.en.length >= seo.length);
});

test("automatic product metadata descriptions stay within the snippet budget", () => {
  const longProduct = {
    ...p,
    description: { ar: "وصف طويل ".repeat(80), en: "Extra details ".repeat(80) },
  };
  for (const locale of ["ar", "en"] as const) {
    const copy = productSearchCopy(longProduct, locale);
    assert.ok(copy.description.length <= 155);
    assert.ok(copy.description.includes(longProduct.partNumber));
  }
});

test("zero-price listings cannot generate a misleading merchant offer", () => {
  for (const price of [0, -1]) {
    const product = { ...p, price, sale: null };
    const structured = productStructuredData(product, "en", "https://mopc.store", ["/part.jpg"]);
    assert.ok(structured, "published product may retain its informational Product node");
    assert.equal(structured.offers, undefined, "nonpositive price must not become an Offer");
  }
  const promotionalZero = productStructuredData({ ...p, sale: 0 }, "en", "https://mopc.store", []);
  assert.equal(promotionalZero?.offers, undefined);
});

test("product markup uses public identifiers, real images and EGP without claiming stock or finance", () => {
  const data = productStructuredData(p, "ar", "https://example.com", [
    "/part.jpg",
  ])!;
  assert.equal(data.offers!.price, "125.00");
  assert.equal(data.offers!.priceCurrency, "EGP");
  assert.equal(data.mpn, p.partNumber);
  assert.deepEqual(data.image, ["https://example.com/part.jpg"]);
  assert.equal(data.url, `https://example.com/ar/products/${p.slug}`);
  const json = JSON.stringify(data);
  assert.ok(!json.includes('"cost"'));
  assert.ok(!json.includes("availability"));
  assert.ok(!json.includes("acceptedPaymentMethod"));
  assert.equal(
    productStructuredData(demoProducts[0], "en", "https://example.com", []),
    null,
  );
  assert.equal(
    productStructuredData(
      { ...p, status: "draft" },
      "en",
      "https://example.com",
      [],
    ),
    null,
  );
});

test("merchant shipping schema uses only verified nationwide Egyptian rates and business days", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const rows: MerchantShippingArea[] = governorates.flatMap((g, i) => [
    { id: `s-${g.code}`, name: g.en, governorate: g.en, enabled: true,
      amount: i % 2 ? 9000 : 15000, service_type: "standard",
      delivery_min_hours: 48, delivery_max_hours: 120, business_days: true },
    { id: `e-${g.code}`, name: g.en, governorate: g.en, enabled: true,
      amount: 15000, service_type: "express",
      delivery_min_hours: null, delivery_max_hours: 48, business_days: false },
  ]);
  const parsed = verifiedMerchantShippingDetails(rows, now);
  assert.equal(parsed.length, 2);
  const standard = parsed[0] as any;
  const express = parsed[1] as any;
  assert.equal(standard.shippingDestination.addressCountry, "EG");
  assert.deepEqual(standard.shippingRate, {
    "@type": "MonetaryAmount", currency: "EGP",
    minValue: "90.00", maxValue: "150.00",
  });
  assert.equal(standard.shippingDestination.addressRegion, undefined);
  assert.ok(standard.deliveryTime.businessDays.dayOfWeek.includes("https://schema.org/Saturday"));
  assert.ok(!standard.deliveryTime.businessDays.dayOfWeek.includes("https://schema.org/Friday"));
  assert.equal(express.shippingRate.value, "150.00");
  assert.equal(express.deliveryTime.transitTime.maxValue, 2);
  assert.deepEqual(verifiedMerchantShippingDetails(rows.filter((r) =>
    r.id !== "e-cairo"), now).map((d: any) => d.name), [standard.name],
  "Express is omitted when a single governorate lacks the service");
  assert.deepEqual(verifiedMerchantShippingDetails(rows.map((r) =>
    r.id === "s-cairo" ? { ...r, enabled: false } : r), now)
    .map((d: any) => d.name), [express.name],
  "Do not claim a nationwide standard service if one region is disabled");
  const priceChanged = rows.map((r) =>
    r.id === "e-cairo" ? { ...r, amount: 20000 } : r);
  assert.deepEqual(verifiedMerchantShippingDetails(priceChanged, now)
    .map((d: any) => d.name), [standard.name],
  "Express price is omitted if a national price is no longer uniform");
  const offer = productStructuredData(p, "ar", "https://mopc.store", [], parsed)!;
  assert.equal(offer.offers?.shippingDetails?.length, 2);
  assert.equal(productStructuredData({ ...p, orderable: false }, "ar", "https://mopc.store", [], parsed)!.offers, undefined);
});

test("real MOPC product offers cite the verified Egyptian return policy without invented shipping prices or reviews", () => {
  const item = { ...p, demo: false, status: "published" as const, orderable: true };
  for (const locale of ["ar", "en"] as const) {
    const data = productStructuredData(item, locale, "https://mopc.store", [])!;
    const policy = data.offers?.hasMerchantReturnPolicy;
    assert.deepEqual(policy, {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "EG",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      merchantReturnLink: `https://mopc.store/${locale}/policies/returns`,
    });
    assert.equal("shippingDetails" in (data.offers ?? {}), false);
    assert.equal("aggregateRating" in data, false);
    assert.equal("review" in data, false);
  }
  const unavailable = productStructuredData({ ...item, orderable: false }, "ar", "https://mopc.store", [])!;
  assert.equal(unavailable.offers, undefined);
});

test("orderable stocked SKU exposes truthful Product Offer without invented ratings", () => {
  const stocked = {
    ...p,
    status: "published" as const,
    orderable: true,
    specs: {
      ...p.specs,
      stock_status: "in_stock",
      stock_quantity: "1000",
      product_condition: "new",
    },
  };
  const data = productStructuredData(stocked, "ar", "https://mopc.store", [])!;
  assert.equal(data.offers?.priceCurrency, "EGP");
  assert.equal(data.offers?.availability, "https://schema.org/InStock");
  assert.equal(data.offers?.itemCondition, "https://schema.org/NewCondition");
  assert.equal(data.offers?.price, "125.00");
  assert.equal(data.url, `https://mopc.store/ar/products/${p.slug}`);
  const json = JSON.stringify(data);
  assert.ok(!json.includes("aggregateRating"));
  assert.ok(!json.includes('"review"'));
  assert.equal(productStructuredData({ ...stocked, orderable: false }, "ar", "https://mopc.store", [])!.offers, undefined);
});

test("stable product media URLs are included in product schema and sitemap entries", async () => {
  const { collectSearchPages, sitemapEntries } =
    await import("../src/lib/seo-inventory");
  const pages = collectSearchPages({
    brands: [],
    modelNames: [],
    categories: [],
    cms: [],
    guides: [],
    products: [p],
    productImages: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        product_id: p.id,
        path: "11111111-1111-4111-8111-111111111111.jpg",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        product_id: p.id,
        path: "https://images.example.com/part.webp",
      },
    ],
  });
  const productPage = pages.find((page) => page.kind === "product")!;
  assert.deepEqual(productPage.images, [
    "/product-media/11111111-1111-4111-8111-111111111111",
    "https://images.example.com/part.webp",
  ]);
  const entries = sitemapEntries([productPage], "https://example.com/path");
  assert.deepEqual(entries[0].images, [
    "https://example.com/product-media/11111111-1111-4111-8111-111111111111",
    "https://images.example.com/part.webp",
  ]);
  const data = productStructuredData(
    p,
    "en",
    "https://example.com",
    productPage.images!,
  )!;
  assert.deepEqual(data.image, entries[0].images);
});

test("visible answers reflect the SKU and current payment methods in both languages", () => {
  for (const locale of ["ar", "en"] as const) {
    const answers = productAnswers(p, locale);
    assert.equal(answers.length, 5);
    assert.ok(answers.some((a) => a.answer.includes(p.partNumber)));
    assert.ok(answers.some((a) => a.answer.includes("Germany")));
    assert.ok(answers.some((a) => /Valu/.test(a.answer)));
    assert.ok(
      answers.some((a) =>
        locale === "ar"
          ? a.answer.includes("شروط الضمان المكتوبة")
          : a.answer.includes("product-specific warranty terms"),
      ),
    );
    assert.ok(!JSON.stringify(answers).includes("9000"));
  }
});

test("product answers explain genuine brand fallback and use only recorded warranty periods", () => {
  const generic = {
    ...p,
    manufacturer: "أصلي",
    specs: { ...p.specs, warranty_months: "6" },
  };
  const ar = productAnswers(generic, "ar");
  const en = productAnswers(generic, "en");
  assert.ok(ar.some((item) => item.answer.includes("6 شهور")));
  assert.ok(en.some((item) => item.answer.includes("6 months")));
  assert.ok(
    ar.some((item) => item.answer.includes("اسم الشركة المصنعة مش متسجل")),
  );
  assert.ok(
    en.some((item) => item.answer.includes("maker’s name is not recorded")),
  );
  const unknown = productAnswers({ ...generic, specs: {} }, "en");
  assert.ok(!unknown.some((item) => item.answer.includes("6 months")));
  assert.ok(!unknown.some((item) => /MOPC lists genuine spare parts|agent or supplier warranty/.test(item.answer)));
  assert.ok(!productAnswers({ ...generic, specs: {} }, "ar").some((item) =>
    item.answer.includes("قطع الغيار في موبِك أصلية بضمان الوكيل")));
  assert.ok(en.some((item) => item.answer.includes("6 months")));

});

test("deleted makes and models stay absent from navigation and SEO inventory for every make", async () => {
  const { coveredBrands, targetBrands } =
    await import("../src/lib/vehicle-coverage");
  const { collectSearchPages } = await import("../src/lib/seo-inventory");
  const existing = targetBrands.map((b) => ({
    slug: b.slug,
    name: b.name,
    ar: b.ar,
    models: [`saved-${b.slug}`],
  }));
  const before = JSON.stringify(existing);
  const covered = coveredBrands(existing);
  assert.deepEqual(covered, existing);
  assert.equal(JSON.stringify(existing), before);
  assert.deepEqual(coveredBrands([]), []);
  const pages = collectSearchPages({
    brands: covered,
    modelNames: [],
    categories: [],
    cms: [],
    guides: [],
    products: [],
  });
  for (const brand of targetBrands) {
    assert.ok(
      pages.some((p) => p.path === `/brands/${brand.slug}/saved-${brand.slug}`),
    );
    for (const removed of brand.models) {
      assert.ok(
        !covered
          .find((b) => b.slug === brand.slug)!
          .models.includes(removed.slug),
      );
      assert.ok(
        !pages.some((p) => p.path === `/brands/${brand.slug}/${removed.slug}`),
      );
    }
  }
  assert.deepEqual(coveredBrands(covered), covered);
});

test("buying guides have complete Arabic and English answers and unique routes", async () => {
  const { buyingGuides } = await import("../src/lib/buying-guides");
  assert.equal(
    new Set(buyingGuides.map((g) => g.slug)).size,
    buyingGuides.length,
  );
  for (const guide of buyingGuides) {
    assert.ok(/^[a-z0-9-]+$/.test(guide.slug));
    for (const locale of ["ar", "en"] as const) {
      assert.ok(guide.title[locale]);
      assert.ok(guide.description[locale]);
      assert.ok(guide.sections.length >= 3);
      assert.ok(
        guide.sections.every((s) => s.heading[locale] && s.body[locale]),
      );
    }
  }
});

test("vehicle fields allow unknown details and validate optional powertrain values", async () => {
  const { vehicleInput } = await import("../src/lib/vehicle-input");
  const base = {
    id: "config-1",
    model_id: "opel-astra",
    year: 2021,
    engine: "1.4 petrol",
  };
  assert.equal(vehicleInput.safeParse(base).success, true);
  assert.equal(
    vehicleInput.safeParse({
      ...base,
      fuel_type: "petrol",
      forced_induction: "turbo",
      transmission: "automatic",
      engine_capacity: 1400,
    }).success,
    true,
  );
  assert.equal(
    vehicleInput.safeParse({ ...base, transmission: "unknown-option" }).success,
    false,
  );
  assert.equal(
    vehicleInput.safeParse({ ...base, engine_capacity: -1 }).success,
    false,
  );
  assert.equal(vehicleInput.safeParse({ ...base, year: 1940 }).success, false);
});

test("blank localized SEO fields retain automatic metadata and restrictions appear in answers", async () => {
  const { productInput } = await import("../src/lib/validation");
  const partial = {
    ...p,
    seo: {
      title: { ar: "عنوان عربي", en: "" },
      description: { ar: "", en: "" },
    },
    specs: { ...p.specs, fitment_notes_en: "Front only; excludes version X" },
  };
  assert.equal(productInput.safeParse(partial).success, true);
  assert.equal(productSearchCopy(partial, "ar").title, "عنوان عربي");
  assert.ok(productSearchCopy(partial, "en").title.includes(p.partNumber));
  assert.ok(
    productAnswers(partial, "en").some((a) =>
      a.answer.includes("excludes version X"),
    ),
  );
});

test("callback inquiries require a valid mobile number, consent and a meaningful message", async () => {
  const { contactInput } = await import("../src/lib/contact-input");
  const input = {
    phone: "01012345678",
    topic: "warranty",
    inquiry: "Please contact me about the warranty for my order.",
    consent: "yes",
    ui_locale: "en",
  };
  assert.equal(contactInput.safeParse(input).success, true);
  assert.equal(
    contactInput.safeParse({ ...input, phone: "invalid" }).success,
    false,
  );
  assert.equal(
    contactInput.safeParse({ ...input, consent: undefined }).success,
    false,
  );
  assert.equal(
    contactInput.safeParse({ ...input, topic: "invalid" }).success,
    false,
  );
  assert.equal(
    contactInput.safeParse({ ...input, inquiry: " " }).success,
    false,
  );
});

test("Egypt shipping coverage has 27 governorates and validates configured rates", async () => {
  const { governorates, shippingLabel } = await import("../src/lib/shipping");
  const { shippingInput } = await import("../src/lib/shipping-input");
  assert.equal(governorates.length, 27);
  assert.equal(new Set(governorates.map((g) => g.code)).size, 27);
  const option = {
    id: "eg-cairo-standard",
    name: "Cairo - standard",
    governorate: "Cairo",
    service_type: "standard" as const,
    amount: 12550,
    delivery_min_hours: 48,
    delivery_max_hours: 120,
    business_days: true,
  };
  assert.ok(shippingLabel(option, "ar").includes("القاهرة"));
  assert.ok(shippingLabel(option, "en").includes("2–5 business days"));
  assert.ok(
    shippingLabel(
      {
        ...option,
        service_type: "express",
        delivery_min_hours: null,
        delivery_max_hours: 48,
        business_days: false,
      },
      "en",
    ).includes("Within 48 hours"),
  );
  assert.equal(
    shippingInput.safeParse({ ...option, enabled: true }).success,
    true,
  );
  assert.equal(
    shippingInput.safeParse({
      ...option,
      enabled: true,
      starts_at: "2099-01-01T00:00:00+00:00",
      ends_at: null,
    }).success,
    true,
  );
  assert.equal(
    shippingInput.safeParse({ ...option, amount: null, enabled: false })
      .success,
    true,
  );
  assert.equal(
    shippingInput.safeParse({ ...option, amount: null, enabled: true }).success,
    false,
  );
  assert.equal(
    shippingInput.safeParse({ ...option, amount: -1, enabled: true }).success,
    false,
  );
  assert.equal(
    shippingInput.safeParse({ ...option, amount: 0, enabled: true }).success,
    true,
  );
});

test("sitemap inventory excludes demos, drafts and invalid/private CMS routes", async () => {
  const { collectSearchPages, sitemapEntries } =
    await import("../src/lib/seo-inventory");
  const common = {
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل", models: ["astra"] }],
    modelNames: [
      { brand: "opel", slug: "astra", name: { ar: "استرا", en: "Astra" } },
    ],
    categories: [],
    guides: [],
    products: [
      demoProducts[0],
      { ...p, slug: "real-part" },
      { ...p, slug: "draft-part", status: "draft" },
    ],
    cms: [
      {
        slug: "policies/returns",
        title: { ar: "الإرجاع", en: "Returns" },
        published: true,
      },
      {
        slug: "policies/privacy",
        title: { ar: "الضمان", en: "Warranty" },
        published: false,
      },
      { slug: "account", title: { ar: "خاص", en: "Private" }, published: true },
      {
        slug: "nonexistent-route",
        title: { ar: "غير موجود", en: "Missing" },
        published: true,
      },
    ],
  };
  const pages = collectSearchPages(common);
  assert.ok(pages.some((page) => page.path === "/products/real-part"));
  assert.ok(pages.some((page) => page.path === "/policies/returns"));
  for (const excluded of [
    "/products/" + demoProducts[0].slug,
    "/products/draft-part",
    "/policies/privacy",
    "/account",
    "/nonexistent-route",
  ])
    assert.ok(!pages.some((page) => page.path === excluded));
  const entries = sitemapEntries(pages, "https://example.com/ignored-path/");
  assert.equal(entries.length, pages.length * 2);
  assert.ok(
    entries.every(
      (e) =>
        e.url.startsWith("https://example.com/") &&
        !e.url.includes("ignored-path"),
    ),
  );
  assert.ok(
    entries.every(
      (e) =>
        e.alternates.languages["ar-EG"].startsWith("https://example.com/ar") &&
        e.alternates.languages["en-EG"].startsWith("https://example.com/en"),
    ),
  );
  assert.equal(new Set(entries.map((e) => e.url)).size, entries.length);
});

test("site identity provides stable entity IDs without unsupported merchant claims", async () => {
  const { siteIdentity } = await import("../src/lib/site-identity");
  const data = siteIdentity("https://example.com/en", "Mansokar");
  assert.equal(data["@graph"][0]["@id"], "https://example.com/#organization");
  assert.ok(!JSON.stringify(data).includes("address"));
  assert.ok(!JSON.stringify(data).includes("aggregateRating"));
  const { siteCopy } = await import("../src/lib/site-copy");
  for (const locale of ["ar", "en"] as const) {
    const copy = siteCopy[locale];
    const localized = siteIdentity("https://example.com", copy.name, locale);
    for (const entity of localized["@graph"]) {
      assert.equal(entity.name, copy.name);
      assert.equal(entity.description, copy.description);
      assert.equal(
        entity.alternateName,
        siteCopy[locale === "ar" ? "en" : "ar"].name,
      );
    }
  }
});

test("model-scoped public copy expands every range year without exposing other models", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const item = publicProduct(
    {
      ...p,
      specs: {
        "car_years:opel-astra": "2015,2016,2017,2018,2019,2020",
        "car_years:other": "2021",
      },
    },
    {
      modelId: "opel-astra",
      make: "opel",
      model: "astra",
      name: { ar: "أوبل أسترا", en: "Opel Astra" },
    },
  );
  for (let year = 2015; year <= 2020; year++)
    assert.ok(item.description.en.includes(`Opel Astra ${year}`));
  assert.ok(!JSON.stringify(item).includes("2021"));
});

test("customer specs label warranty months and never present a part type as a country", async () => {
  const { countryOfOrigin, productSpecifications } =
    await import("../src/lib/product-specifications");
  const { publicProduct } = await import("../src/lib/public-product");
  for (const value of [
    "أصلي",
    "Original",
    "OEM",
    "After Market",
    "Genuine Parts",
    "غير محدد",
  ])
    assert.equal(countryOfOrigin(value), "");
  assert.equal(countryOfOrigin("Germany"), "Germany");
  const item = {
    ...p,
    specs: {
      country_of_origin: "أصلي",
      warranty_months: "6",
      "car_years:hidden": "2020",
    },
  };
  const ar = productSpecifications(item, "ar"),
    en = productSpecifications(item, "en");
  assert.deepEqual(
    ar.find((r) => r.key === "warranty_months"),
    { key: "warranty_months", label: "مدة الضمان", value: "٦ شهور" },
  );
  assert.equal(en.find((r) => r.key === "warranty_months")!.value, "6 months");
  assert.equal(
    productSpecifications(
      {
        ...item,
        specs: { ...item.specs, stock_status: "in_stock", stock_quantity: "0" },
      },
      "en",
    ).find((r) => r.key === "stock_status")!.value,
    "Out of stock",
  );
  assert.equal(
    ar.find((r) => r.key === "country_of_origin")!.value,
    "غير محدد",
  );
  assert.ok(!JSON.stringify(ar).includes("car_years"));
  assert.equal(publicProduct(item).specs.country_of_origin, "");
  assert.ok(
    !JSON.stringify(
      productStructuredData(item, "ar", "https://example.test", []),
    ).includes('"additionalProperty"'),
  );
  assert.ok(
    !productAnswers(item, "ar").some((a) =>
      a.answer.includes("بلد المنشأ: أصلي"),
    ),
  );
});

test("checkout groups translated governorates once and retains distinct delivery rates", async () => {
  const { shippingGovernorates } = await import("../src/lib/shipping");
  const areas = [
    {
      id: "normal",
      name: "Cairo normal",
      governorate: "Cairo",
      amount: 75,
      service_type: "standard" as const,
    },
    {
      id: "express",
      name: "Cairo express",
      governorate: "القاهرة",
      amount: 125,
      service_type: "express" as const,
    },
    { id: "giza", name: "Giza normal", governorate: "giza", amount: 0 },
  ];
  for (const locale of ["ar", "en"] as const) {
    const groups = shippingGovernorates(areas, locale);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].label, locale === "ar" ? "القاهرة" : "Cairo");
    assert.deepEqual(
      groups[0].areas.map((a) => [a.id, a.amount]),
      [
        ["normal", 75],
        ["express", 125],
      ],
    );
    assert.equal(groups[1].areas[0].amount, 0);
  }
  assert.deepEqual(shippingGovernorates([], "en"), []);
});

test("product card vehicles show localized makes, models and exact year ranges", async () => {
  const { productCardVehicles } =
    await import("../src/lib/product-card-vehicles");
  const catalog = {
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل" }],
    models: [
      {
        id: "astra",
        brand: "opel",
        slug: "astra",
        name: { en: "Astra", ar: "أسترا" },
      },
    ],
  };
  const product = {
    specs: {
      "car_years:astra": "2015,2016,2018,2019,2019",
      "car_years:deleted": "2020",
    },
  };
  assert.deepEqual(productCardVehicles(product, catalog, "en"), [
    { id: "astra", name: "Opel Astra", years: "2015–2016, 2018–2019" },
  ]);
  assert.equal(
    productCardVehicles(product, catalog, "ar")[0].name,
    "أوبل أسترا",
  );
  const context = {
    modelId: "astra",
    make: "opel",
    model: "astra",
    year: 2018,
    name: { en: "Opel Astra 2018", ar: "أوبل أسترا 2018" },
  };
  assert.equal(
    productCardVehicles(product, catalog, "en", context)[0].years,
    "2018",
  );
  assert.deepEqual(
    productCardVehicles(product, catalog, "en", { ...context, year: 2017 }),
    [],
  );
  assert.deepEqual(productCardVehicles({ specs: {} }, catalog, "en"), []);
  assert.equal(
    productCardVehicles({ specs: {} }, catalog, "en", context, true)[0].years,
    "2018",
  );
});

test("canonical product metadata and descriptions include every recorded make, model and year range", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const catalog = {
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل" }],
    models: [
      {
        id: "astra",
        brand: "opel",
        slug: "astra",
        name: { ar: "أسترا", en: "Astra" },
      },
      {
        id: "corsa",
        brand: "opel",
        slug: "corsa",
        name: { ar: "كورسا", en: "Corsa" },
      },
    ],
  };
  const raw = {
    ...p,
    specs: {
      "car_years:astra": "2015,2016,2018",
      "car_years:corsa": "2021,2022",
    },
  };
  const before = JSON.stringify(raw);
  const projected = publicProduct(raw, undefined, false, catalog);
  for (const locale of ["ar", "en"] as const) {
    const copy = productSearchCopy(projected, locale);
    for (const label of [
      locale === "ar" ? "أوبل أسترا" : "Opel Astra",
      locale === "ar" ? "أوبل كورسا" : "Opel Corsa",
      "2015–2016, 2018",
      "2021–2022",
      p.partNumber,
    ]) {
      assert.ok(copy.title.includes(label), `${locale} title missing ${label}`);
      assert.ok(
        copy.description.includes(label),
        `${locale} description missing ${label}`,
      );
      assert.ok(projected.description[locale].includes(label));
    }
  }
  assert.equal(JSON.stringify(raw), before);
  assert.ok(!JSON.stringify(projected).includes("car_years:"));
  const scoped = publicProduct(
    raw,
    {
      modelId: "astra",
      make: "opel",
      model: "astra",
      year: 2018,
      name: { ar: "أوبل أسترا 2018", en: "Opel Astra 2018" },
    },
    false,
    catalog,
  );
  assert.ok(scoped.description.en.includes("Opel Astra 2018"));
  assert.ok(!scoped.description.en.includes("Corsa"));
  const manual = publicProduct(
    {
      ...raw,
      seo: {
        manual: true,
        title: { ar: "عنوان مخصص", en: "Custom title" },
        description: { ar: "وصف مخصص", en: "Custom description" },
      },
    },
    undefined,
    false,
    catalog,
  );
  assert.ok(manual.seo!.title!.en.startsWith("Custom title"));
  assert.ok(manual.seo!.title!.en.includes("Opel Corsa 2021–2022"));
  assert.ok(manual.seo!.description!.ar.includes("أوبل أسترا 2015–2016, 2018"));
});


test("Product JSON-LD publishes only checksum-valid GTIN identifiers", () => {
  const withGtin = {
    ...p,
    specs: { ...p.specs, gtin: "4006381333931" },
  };
  const valid = productStructuredData(withGtin, "ar", "https://mopc.store", [])!;
  assert.equal((valid as Record<string, unknown>).gtin13, "4006381333931");

  const bad = productStructuredData({
    ...withGtin,
    specs: { ...withGtin.specs, gtin: "4006381333932" },
  }, "ar", "https://mopc.store", [])!;
  assert.ok(!("gtin13" in bad));
  assert.ok(!("gtin" in bad));
});


test("automatic public SEO copy does not invent stock or genuine-part claims", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const { automaticProduct } = await import("../src/lib/product-automation");
  const raw = {
    ...p,
    orderable: false,
    specs: {
      ...p.specs,
      "car_years:opel-astra": "",
    },
  };
  const projected = publicProduct(raw, undefined, false, {
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل" }],
    models: [{
      id: "opel-astra",
      brand: "opel",
      slug: "astra",
      name: { ar: "أسترا", en: "Astra" },
    }],
  });
  for (const locale of ["ar", "en"] as const) {
    assert.ok(projected.description[locale].includes(p.partNumber));
    assert.ok(projected.description[locale].includes(locale === "ar" ? "أسترا" : "Astra"));
    assert.doesNotMatch(projected.description[locale], /available to order|genuine spare parts|متاحة للطلب|قطعة غيار أصلية/i);
  }
  const generated = automaticProduct({
    name: p.name,
    manufacturer: p.manufacturer,
    partNumber: p.partNumber,
    vehicles: [],
    months: null,
    sku: p.sku,
  });
  assert.doesNotMatch(generated.description.en, /Order in Egypt|available to order/i);
  assert.doesNotMatch(generated.description.ar, /متاح للطلب/i);
});


test("recorded alternate part numbers are deduplicated, bounded and never mislabelled OEM", () => {
  const raw = {
    ...p,
    partNumber: "OP-123",
    partNumbers: [" OP-123 ", "REF-9", "ref-9", "", "OEM-UNVERIFIED", " REF-10 "],
  };
  assert.deepEqual(recordedPartReferences(raw), ["REF-9", "OEM-UNVERIFIED", "REF-10"]);
  const { additionalProperty } = productStructuredData(raw, "ar", "https://mopc.store", [])!;
  assert.ok(additionalProperty?.some((item) =>
    item.name === "Additional recorded part reference" && item.value === "REF-9"
  ));
  assert.ok(!additionalProperty?.some((item) => item.name === "Verified OEM number"));
  assert.ok(!additionalProperty?.some((item) => item.value === "OP-123"));
  assert.deepEqual(recordedPartReferences({ ...p, partNumbers: [] }), []);
});

test("automated product headline prioritizes part number, model and maker over long year-range decoration", () => {
  const source = "خرطوم هواء تربو بالحساس 1.4 AVORTEX | أوبل استرا j 2012–2022 | 392000871";
  const compact = productSerpTitle(source, "موبِك");
  assert.ok(compact.length < 70, compact);
  assert.ok(compact.includes("AVORTEX"));
  assert.ok(compact.includes("أوبل استرا j"));
  assert.ok(compact.includes("392000871"));
  assert.ok(!compact.includes("2012–2022")); // still present in the item body and meta description
  const short = "فلتر هواء WIX | أوبل أسترا J | WA9653";
  assert.equal(productSerpTitle(short, "موبِك"), short + " | موبِك");
  const manual = productSerpTitle(source, "موبِك", true);
  assert.ok(manual.includes("2012–2022"));
  assert.ok(manual.endsWith("| موبِك"));
  assert.equal(productSerpTitle("طقم فرامل GM | أوبل 2012–2022 | 12345678", "موبِك").includes("12345678"), true);
});

test("automatic SERP titles omit the store suffix before losing a part reference", () => {
  const title = "عمة هواء كامله GM | شيفروليه كابتيفا 2019–2023 | 23995320";
  const result = productSerpTitle(title, "موبِك");
  assert.ok(result.length < 65, result);
  assert.ok(result.includes("23995320"));
  assert.ok(result.includes("GM"));
  assert.ok(result.includes("شيفروليه"));
});

test("non-orderable public catalog products never advertise purchasable offers", () => {
  const available = productStructuredData(
    { ...p, orderable: true },
    "ar",
    "https://mopc.store",
    [],
  );
  const unavailable = productStructuredData(
    { ...p, orderable: false },
    "ar",
    "https://mopc.store",
    [],
  );
  assert.ok(available?.offers);
  assert.equal(unavailable?.offers, undefined);
  assert.equal(unavailable?.["@type"], "Product");
  assert.equal(unavailable?.mpn, p.partNumber);
});

test("EGP piaster-priced merchant offers match user-visible prices", async () => {
  const { money } = await import("../src/lib/catalog");
  const { feedExclusionReasons, merchantFeed } = await import("../src/lib/merchant-feed");
  const item = {
    ...p,
    price: 50998,
    sale: null,
    orderable: true,
    status: "published" as const,
    specs: { stock_status: "in_stock", product_condition: "new" },
  };
  assert.ok(money(item.price, "ar").includes("509.98"));
  assert.ok(!feedExclusionReasons(item, "ar", ["/part.jpg"]).length);
  assert.equal(
    productStructuredData(item, "ar", "https://mopc.store", [])?.offers?.price,
    "509.98",
  );
  assert.ok(
    merchantFeed([{ product: item, images: ["/part.jpg"] }], "ar", "https://mopc.store")
      .includes("<g:price>509.98 EGP</g:price>"),
  );
});

test("generated product descriptions avoid partial trailing words without changing manual SEO", () => {
  assert.equal(conciseSearchSnippet("Front brake pads Opel Astra J in Egypt", 28), "Front brake pads Opel Astra");
  assert.equal(conciseSearchSnippet("رقم القطعة 12345 ومناسب للمراجعة", 19), "رقم القطعة 12345");
  const manual = "Specialized product description written by the catalog editor and retained verbatim.";
  assert.equal(productSearchCopy({ ...p, seo: { description: { ar: manual, en: manual } } }, "en").description, manual);
  assert.ok(productSearchCopy({ ...p, description: { ar: "تفاصيل إضافية ".repeat(25), en: "More details ".repeat(25) } }, "ar").description.length <= 155);
});

test("product SEO guides require actual recorded target make model IDs", async () => {
  const { relatedGuideSlugsForModels } = await import("../src/lib/guide-related-links");
  const models = [
    { id: "peugeot301id", brand: "peugeot" },
    { id: "chevroletoptraid", brand: "chevrolet" },
  ];
  const guides = [
    { slug: "peugeot-2008-3008-parts-check" },
    { slug: "peugeot-301-308-508-part-numbers" },
    { slug: "check-part-compatibility" },
  ];
  assert.deepEqual(relatedGuideSlugsForModels(models, ["peugeot301id"], guides),
    ["peugeot-2008-3008-parts-check", "peugeot-301-308-508-part-numbers"]);
  assert.deepEqual(relatedGuideSlugsForModels(models, ["chevroletoptraid"], guides), []);
  assert.deepEqual(relatedGuideSlugsForModels(models, ["missing"], guides), []);
  const source = (await import("node:fs")).readFileSync("src/app/[locale]/[[...path]]/page.tsx", "utf8");
  assert.ok(source.includes("relatedGuideSlugsForModels("));
  assert.ok(source.includes('compatibleCars.filter((car) => Boolean(car.href))'));
});

test("Egyptian search copy uses the brake part, localized model and current price", async () => {
  const { publicProduct } = await import("../src/lib/public-product");
  const item = publicProduct({ ...p, category: "brakes", name: { ar: "تيل امامي", en: "Front pads" },
    seo: undefined, specs: { "car_years:mokka": "2018,2019" } }, undefined, false, {
    brands: [{ slug: "opel", ar: "أوبل", name: "Opel" }],
    models: [{ id: "mokka", slug: "mokka", brand: "opel", name: { ar: "Mokka", en: "Mokka" } }],
  });
  assert.match(item.seo!.title!.ar, /تيل فرامل أمامي أوبل موكا/);
  assert.match(item.seo!.description!.ar, /125 جنيه/);
  assert.ok(item.seo!.description!.ar.includes(p.partNumber));
  assert.ok(item.seo!.description!.ar.includes("2018–2019"));
});

test("year queries separate the part, model, position and Arabic digits", async () => {
  const { yearTerms, vehicleTerms, matchesPosition } = await import("../src/lib/year-search");
  const catalog = {
    brands: [{ slug: "opel", ar: "أوبل", name: "Opel" }],
    models: [{ id: "j", slug: "astra-j", brand: "opel", name: { ar: "استرا j", en: "Astra J" } }],
  };
  for (const q of ["سعر تيل فرامل أوبل أسترا جي ٢٠١٥", "Opel Astra J 2015 brake pads", "تيل فرامل استرا J 2015"]) {
    const parsed = vehicleTerms(yearTerms(q)!, catalog);
    assert.deepEqual(parsed, { make: "opel", model: "astra-j", year: 2015, query: "تيل", position: undefined });
  }
  assert.equal(vehicleTerms(yearTerms("تيل فرامل 2015")!,catalog).query,"تيل");
  assert.equal(vehicleTerms(yearTerms("فلتر زيت 2015")!,catalog).query,"فلتر زيت");
  assert.equal(yearTerms("P2015.1"),undefined);
  assert.equal(yearTerms("2015"),undefined);
  assert.equal(yearTerms("2012–2022"),undefined);
  const pos = vehicleTerms(yearTerms("تيل أمامي 2015")!,catalog).position!;
  assert.ok(matchesPosition({...p,name:{ar:"تيل امامى",en:"Pads"}},pos));
  assert.ok(!matchesPosition({...p,name:{ar:"تيل خلفي",en:"Rear"}},pos));
});

test("Egyptian terms, photo descriptions and related items preserve part and model boundaries", async () => {
  const { egyptianSearch, photoLabel, sameModelParts } = await import("../src/lib/discovery");
  assert.equal(egyptianSearch("لقم فرامل أوبل 2015"),"تيل فرامل أوبل 2015");
  assert.equal(egyptianSearch("طرمبة ميه"),"طلمبة مياه");
  assert.equal(egyptianSearch("P15313.12"),"P15313.12");
  const item = {...p, status: "published" as const, specs: {"car_years:j":"2015,2017"}};
  assert.equal(photoLabel(item,"ar","صورة العبوة من الخلف"),"صورة العبوة من الخلف");
  assert.ok(photoLabel(item,"ar","123456.jpg").includes(item.partNumber));
  const candidates = [item,{...item,id:"other",specs:{"car_years:j":"2016"}},{...item,id:"match"}];
  assert.deepEqual(sameModelParts(item,candidates,"j","ar").map(x=>x.id),["match"]);
});

test("all-year models remain explicit and shipping wording is consistent", async () => {
  const { productCardVehicles } = await import("../src/lib/product-card-vehicles");
  const { deliveryWording } = await import("../src/lib/site-copy");
  const catalog = {brands:[{slug:"opel",name:"Opel",ar:"أوبل"}],models:[{id:"astra",brand:"opel",slug:"astra",name:{ar:"أسترا",en:"Astra"}}]};
  assert.deepEqual(productCardVehicles({specs:{"car_years:astra":""}},catalog,"ar"),[{id:"astra",name:"أوبل أسترا",years:""}]);
  assert.equal(deliveryWording("الشحن والتوصيل داخل مصر","ar"),"توصيل لأي مكان في مصر");
  assert.equal(deliveryWording("مواعيد التوصيل داخل مصر، وتكلفة الشحن حسب المحافظة","ar"),"مواعيد توصيل لأي مكان في مصر، وتكلفة الشحن حسب المحافظة");
  assert.equal(deliveryWording("Delivery in Egypt","en"),"Delivery anywhere in Egypt");
});
