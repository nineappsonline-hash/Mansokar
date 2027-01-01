import { test } from "node:test";
import { compactMetaDescription } from "../src/lib/seo-text";

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { demoProducts } from "../src/lib/catalog";
import {
  siteOrigin,
  migrationRedirect,
  indexingApproved,
} from "../src/lib/site-url";
import {
  canonicalPage,
  eligibleProduct,
  productIndexingBlockers,
  verifiedAvailability,
  hasModelApplication,
} from "../src/lib/seo-policy";
import { sitemapXml, sitemapIndex } from "../src/lib/sitemap-xml";
import { collectSearchPages } from "../src/lib/seo-inventory";
import { siteCopy } from "../src/lib/site-copy";
import {
  merchantFeed,
  validGtin,
  feedExclusionReasons,
} from "../src/lib/merchant-feed";
import { browserAnalyticsInput } from "../src/lib/analytics-input";
import { duplicateProductReview } from "../src/lib/duplicate-product-audit";
import { publicProductSlug } from "../src/lib/public-product";
import { DUPLICATE_PRODUCT_ALIASES, LEGACY_DUPLICATE_PRODUCT_SLUGS, duplicateProductRedirectPath, isDuplicateProductAlias, canonicalProductId } from "../src/lib/duplicate-product-aliases";
import { canonicalCartItems } from "../src/lib/cart";
import { targetModel, brandModelBuyingNotes } from "../src/lib/vehicle-coverage";
import { brandModelCategoryLinks } from "../src/lib/brand-model-category-links";
import { modelBuyingEditorial } from "../src/lib/model-buying-editorial";
import { csvReport, seoHealthRows, seoRemediationPriority, sortedSeoRemediationRows, usableImageReference, genericCatalogName, filterSeoRemediationRows } from "../src/lib/seo-health";
const product = {
  ...demoProducts[0],
  demo: false,
  status: "published" as const,
  specs: {},
  name: { ar: "فلتر زيت", en: "Oil filter" },
};
test("five target model pages have unique bilingual advice and SEO metadata without unverified fitment", () => {
  const targets = [
    ["opel", "astra-j"], ["opel", "insignia-a"],
    ["opel", "grandland-x"], ["chevrolet", "cruze"],
    ["chevrolet", "captiva"],
  ] as const;
  const intros = new Set<string>();
  for (const [make, model] of targets) {
    const editorial = modelBuyingEditorial(make, model);
    assert.ok(editorial?.intro.ar.length && editorial.intro.en.length);
    assert.equal(editorial.reviewSteps.length, 3);
    assert.equal(editorial.questions.length, 3);
    for (const question of editorial.questions) {
      assert.ok(question.question.ar.length > 12);
      assert.ok(question.question.en.length > 12);
      assert.ok(question.answer.ar.length > 25);
      assert.ok(question.answer.en.length > 25);
    }
    intros.add(editorial.intro.ar);
    assert.ok(editorial.reviewSteps.some((step) =>
      /رقم القطعة|part number|reference number|reference/i.test(
        step.ar + " " + step.en,
      ),
    ), "Every guide must instruct actual part-reference verification");
  }
  assert.equal(intros.size, 5, "Each model should have original editorial copy");
  assert.equal(modelBuyingEditorial("opel", "unknown-model"), undefined);
  assert.equal(modelBuyingEditorial("peugeot", "3008"), undefined);
  const page = readFileSync("src/app/[locale]/[[...path]]/page.tsx", "utf8");
  const component = readFileSync("src/components/model-search-content.tsx", "utf8");
  assert.ok(page.includes('path.length === 3 && page === 1'));
  assert.ok(page.includes("focusedEditorial?.intro.ar"));
  assert.ok(page.includes("focusedEditorial?.intro.en"));
  assert.ok(page.includes('target?.name.en ?? model?.name.en'));
  assert.ok(page.includes('target?.name.ar ?? model?.name.ar'));
  assert.ok(!page.includes('spare parts & prices in Egypt | MOPC`'));
  assert.ok(!page.includes('وأسعارها في مصر | MOPC`'));

  assert.ok(page.includes("modelBuyingEditorial(listingBrand.slug, listingModel.slug)"));
  assert.ok(component.includes("editorial.questions.map("));
  assert.ok(component.includes("editorial.reviewSteps.map("));
});

test("make hub only links real non-duplicate model category pages with published stock", () => {
  const categories = [
    { slug: "brakes", name: { ar: "الفرامل", en: "Brakes" } },
    { slug: "engine", name: { ar: "الموتور", en: "Engine" } },
    { slug: "empty", name: { ar: "غير موجود", en: "Empty" } },
  ];
  const models = [
    { slug: "astra-j", name: { ar: "أسترا J", en: "Astra J" } },
    { slug: "mokka", name: { ar: "موكا", en: "Mokka" } },
    { slug: "missing", name: { ar: "غير مسجل", en: "Missing" } },
  ];
  const groups = brandModelCategoryLinks({
    locale: "ar", make: "opel", makeName: { ar: "أوبل", en: "Opel" },
    models, categories,
    inventory: new Map([
      ["astra-j", { modelTotal: 25,
        categoryTotals: { brakes: 7, engine: 4, empty: 0 } }],
      ["mokka", { modelTotal: 0, categoryTotals: { brakes: 0, engine: 0, empty: 0 } }],
    ]),
  });
  assert.equal(groups.length, 1);
  assert.equal(groups[0].modelSlug, "astra-j");
  assert.ok(groups[0].categories.every((x) => x.count > 0));
  assert.ok(groups[0].categories.every((x) => x.href.startsWith("/ar/brands/opel/astra-j/")));
  assert.ok(!groups[0].categories.some((x) => x.href.endsWith("/empty")));
  const makePage = readFileSync("src/components/car-model-page.tsx", "utf8");
  const route = readFileSync("src/app/[locale]/[[...path]]/page.tsx", "utf8");
  assert.ok(makePage.includes("catalogLinks.some((model) => model.categories.length > 0)"));
  assert.ok(makePage.includes('"check-part-compatibility"'));
  assert.ok(makePage.includes('"oem-and-manufacturer-part-numbers"'));
  assert.ok(makePage.includes('"identify-vehicle-configuration"'));
  assert.ok(makePage.includes("coreGuides.map((guide) =>"));

  assert.ok(route.includes("catalogLinks={publishedModelLinks}"));
  assert.ok(route.includes("inventory: new Map(inventoryCounts.filter("));
});

test("published Opel model pages get curated non-generic fitment notes and live model counts", () => {
  const published = [
    { slug: "grandland-x", name: { ar: "جراند لاند", en: "Grandland X" } },
    { slug: "crossland-x", name: { ar: "كروس لاند", en: "Crossland X" } },
    { slug: "mokka", name: { ar: "موكا", en: "Mokka" } },
  ];
  const notes = brandModelBuyingNotes("opel", published);
  assert.equal(notes.length, 3);
  for (const model of published) {
    const n = targetModel("opel", model.slug)?.note;
    assert.ok(n?.ar.length && n.en.length);
    assert.ok(notes.some((x) => x.slug === model.slug));
  }
  assert.equal(targetModel("opel", "fake-model"), undefined);
  const page = readFileSync("src/app/[locale]/[[...path]]/page.tsx", "utf8");
  const cards = readFileSync("src/components/model-year-cards.tsx", "utf8");
  assert.ok(page.includes("const counts = await cachedModelCategoryTotals("));
  assert.ok(page.includes("publishedProductCount: modelInventory.get(slug)"));
  assert.ok(cards.includes("typeof model.publishedProductCount"));
  assert.ok(cards.includes("No parts currently listed for this model"));
  assert.ok(page.includes("return [slug, undefined] as const"));
});

test("duplicate product aliases redirect old SEO URLs to stable canonical products without affecting order IDs", () => {
  const entries = Object.entries(DUPLICATE_PRODUCT_ALIASES);
  assert.equal(entries.length, 119);
  const aliases = new Set(entries.map(([id]) => id));
  for (const [id, canonicalSlug] of entries) {
    assert.ok(/^[0-9a-f-]{36}$/i.test(id));
    assert.ok(/^[-a-z0-9]+-p-[0-9a-f-]{36}$/i.test(canonicalSlug));
    assert.ok(!aliases.has(canonicalSlug.slice(-36)), "No redirect chains");
    assert.equal(duplicateProductRedirectPath(`/ar/products/legacy-p-${id}`),
      `/ar/products/${canonicalSlug}`);
    assert.equal(duplicateProductRedirectPath(`/en/products/legacy-p-${id}`),
      `/en/products/${canonicalSlug}`);
    assert.equal(isDuplicateProductAlias(id), true);
  }
  for (const [oldSlug, canonicalSlug] of Object.entries(LEGACY_DUPLICATE_PRODUCT_SLUGS)) {
    assert.equal(duplicateProductRedirectPath("/ar/products/" + oldSlug),
      "/ar/products/" + canonicalSlug);
  }
  assert.ok(Object.keys(LEGACY_DUPLICATE_PRODUCT_SLUGS).length >= 119);
  const [oldId, canonicalSlug] = entries[0];
  const newId = canonicalSlug.slice(-36);
  assert.equal(canonicalProductId(oldId), newId);
  assert.equal(canonicalProductId(newId), newId);
  const migrated = canonicalCartItems([
    { id: oldId, qty: 2 }, { id: newId, qty: 3 },
    { id: oldId, qty: 1 }, { id: "unrelated", qty: 1 },
  ]);
  assert.deepEqual(migrated, [{ id: newId, qty: 6 }, { id: "unrelated", qty: 1 }]);
  const action = readFileSync("src/app/api/[action]/route.ts", "utf8");
  const checkout = readFileSync("src/components/checkout-form.tsx", "utf8");
  assert.ok(action.includes("p_items: migratedItems"));
  assert.ok(checkout.includes("items: readCanonicalCart()"));
  assert.equal(duplicateProductRedirectPath("/ar/products/unrelated"), null);
  assert.equal(duplicateProductRedirectPath("/admin"), null);
  assert.equal(duplicateProductRedirectPath("/api/cart"), null);
  const proxy = readFileSync("src/proxy.ts", "utf8");
  const db = readFileSync("src/lib/db.ts", "utf8");
  assert.ok(proxy.includes("duplicateProductRedirectPath(request.nextUrl.pathname)"));
  assert.ok(proxy.includes("NextResponse.redirect(canonical, 308)"));
  assert.ok(db.includes("return options.ids || options.slug ? found"));
  assert.ok(db.includes(".filter((p) => !isDuplicateProductAlias(p.id))"));
});

test("domain cutover stays opt-in and preserves paths without redirect loops or private callbacks", () => {
  const env = {
    NEXT_PUBLIC_SITE_URL: "https://mansokar.vercel.app",
    SEO_DOMAIN_MIGRATION: "false",
  };
  assert.equal(siteOrigin(env), "https://mansokar.vercel.app");
  assert.equal(
    migrationRedirect(new URL("https://mansokar.vercel.app/ar"), env),
    null,
  );
  env.SEO_DOMAIN_MIGRATION = "true";
  assert.equal(siteOrigin(env), "https://mopc.store");
  assert.equal(
    migrationRedirect(
      new URL("https://www.mopc.store/ar/brands/opel?year=2020"),
      env,
    ),
    "https://mopc.store/ar/brands/opel?year=2020",
  );
  for (const url of [
    "https://mopc.store/ar",
    "https://preview.vercel.app/ar",
    "https://mansokar.vercel.app/api/payments",
    "https://mansokar.vercel.app/admin",
  ])
    assert.equal(migrationRedirect(new URL(url), env), null);
  assert.equal(
    indexingApproved({ STORE_LAUNCH_APPROVED: "true", VERCEL_ENV: "preview" }),
    false,
  );
});
test("pagination is self canonical while facets resolve to the base and product locale eligibility is honest", () => {
  assert.equal(
    canonicalPage("/ar/brands/opel/astra", { page: "2" }),
    "/ar/brands/opel/astra?page=2",
  );
  assert.equal(
    canonicalPage("/ar/brands/opel/astra", { page: "2", year: "2020" }),
    "/ar/brands/opel/astra",
  );
  assert.equal(
    canonicalPage("/ar/brands/opel/astra/filters", { page: "2" }),
    "/ar/brands/opel/astra/filters?page=2",
  );
  assert.equal(
    canonicalPage("/en/brands/opel/astra/filters", { page: "3", utm_source: "search" }),
    "/en/brands/opel/astra/filters?page=3",
  );
  assert.equal(
    canonicalPage("/ar/brands/opel/astra/filters", { page: "2", year: "2020" }),
    "/ar/brands/opel/astra/filters",
  );
  assert.equal(
    canonicalPage("/ar/brands/opel/astra/filters", { page: "1" }),
    "/ar/brands/opel/astra/filters",
  );
  assert.equal(
    eligibleProduct(
      { ...product, name: { ar: "فلتر زيت", en: "فلتر زيت" } },
      "en",
    ),
    false,
  );
  assert.equal(eligibleProduct(product, "ar"), true);
});
test("partitioned XML escapes URLs, emits only actual translations and never invents dates", () => {
  const xml = sitemapXml(
    [
      {
        path: "/products/a",
        kind: "product",
        title: product.name,
        locales: ["ar"],
        images: ["/photo?x=1&y=2"],
      },
    ],
    "https://mopc.store",
    "products",
  );
  assert.ok(xml.includes('hreflang="ar-EG"'));
  assert.ok(!xml.includes("en-EG"));
  assert.ok(!xml.includes("<lastmod>"));
  assert.ok(xml.includes("&amp;"));
  assert.equal(
    (sitemapIndex("https://mopc.store").match(/<sitemap>/g) || []).length,
    4,
  );
});
test("merchant discovery excludes unknown stock and emits only verified identifiers and consistent EGP prices", () => {
  assert.equal(verifiedAvailability(product), undefined);
  assert.equal(
    verifiedAvailability({
      specs: { stock_status: "in_stock", stock_quantity: "1000" },
    }),
    "https://schema.org/InStock",
  );
  assert.equal(
    verifiedAvailability({
      specs: { stock_status: "in_stock", stock_quantity: "0" },
    }),
    "https://schema.org/OutOfStock",
  );
  assert.ok(
    feedExclusionReasons(product, "ar", ["/part.jpg"]).includes(
      "unknown_availability",
    ),
  );
  const known = {
    ...product,
    orderable: true,
    specs: {
      stock_status: "in_stock",
      product_condition: "new",
      gtin: "4006381333931",
    },
  };
  const xml = merchantFeed(
    [{ product: known, images: ["/part.jpg"] }],
    "ar",
    "https://mopc.store",
  );
  assert.ok(xml.includes("<g:availability>in_stock</g:availability>"));
  assert.ok(
    xml.includes(`${((known.sale ?? known.price) / 100).toFixed(2)} EGP`),
  );
  assert.ok(validGtin("4006381333931"));
  assert.equal(validGtin("4006381333932"), false);
  assert.equal(validGtin("123456789"), false);
});
test("browser analytics cannot submit purchases, search strings or contact data", () => {
  assert.equal(
    browserAnalyticsInput.safeParse({ event: "purchase" }).success,
    false,
  );
  assert.equal(
    browserAnalyticsInput.safeParse({
      event: "search",
      context: { query: "private contact" },
    }).success,
    false,
  );
  assert.equal(
    browserAnalyticsInput.safeParse({
      event: "vehicle_selected",
      context: { locale: "ar", make: "opel", year: 2020 },
    }).success,
    true,
  );
});
test("stored public slugs survive item name changes and reports exclude private cost and protect spreadsheet formulas", () => {
  const p = { ...product, id: "11111111-1111-4111-8111-111111111111" };
  const slug = publicProductSlug(p);
  assert.equal(
    publicProductSlug({
      ...p,
      name: { ar: "اسم آخر", en: "Another name" },
      specs: { public_slug: slug },
    }),
    slug,
  );
  const rows = seoHealthRows(
    [{ ...p, cost: 1234567 }],
    [],
    [],
    [],
    "https://mopc.store",
  );
  assert.ok(!JSON.stringify(rows).includes("1234567"));
  assert.ok(csvReport([{ name: "=BAD()" }]).includes("'=BAD()"));
});
test("SEO timestamps leave legacy dates unknown, ignore cost-only edits and track public content and image changes", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create table products(id text primary key,name text,cost integer,created_at timestamptz);create table cms_pages(id text);create table vehicle_models(id text);create table product_images(id text,product_id text);create table analytics_events(event text constraint analytics_events_event_check check(event in ('purchase')));insert into products values('legacy','Old',10,now());`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261109101710_seo_content_dates_and_analytics.sql",
        "utf8",
      ),
    );
    const stamp = async () =>
      (
        await db.query<{ stamp: string | null }>(
          "select seo_updated_at::text as stamp from products where id='legacy'",
        )
      ).rows[0].stamp;
    assert.equal(await stamp(), null);
    await db.exec("update products set cost=20 where id='legacy'");
    assert.equal(await stamp(), null);
    await db.exec("update products set name='Changed' where id='legacy'");
    assert.ok(await stamp());
    await db.exec(
      "update products set seo_updated_at=null where id='legacy';insert into product_images values('photo','legacy')",
    );
    assert.ok(await stamp());
  } finally {
    await db.close();
  }
});

test("EGP piaster prices match the visible product page, JSON-LD and Merchant feed", async () => {
  const { productStructuredData } = await import("../src/lib/product-seo");
  const { money } = await import("../src/lib/catalog");
  const priced = {
    ...product,
    price: 12345,
    sale: null,
    orderable: true,
    specs: { stock_status: "in_stock", product_condition: "new" },
  };
  assert.ok(money(priced.price, "ar").includes("123.45"));
  assert.match(money(12300, "ar"), /123/);
  assert.ok(!feedExclusionReasons(priced, "ar", ["/image.jpg"]).includes("invalid_price"));
  const schema = productStructuredData(priced, "ar", "https://mopc.store", []);
  assert.equal(schema?.offers?.price, "123.45");
  const xml = merchantFeed([{ product: priced, images: ["/image.jpg"] }], "ar", "https://mopc.store");
  assert.ok(xml.includes("<g:price>123.45 EGP</g:price>"));
  assert.ok(feedExclusionReasons({ ...priced, price: -1 }, "ar", ["/image.jpg"]).includes("invalid_price"));
});

test("genuine fallback remains visible copy without claiming a verified manufacturer in product data or feed", async () => {
  const { productStructuredData } = await import("../src/lib/product-seo");
  const generic = { ...product, manufacturer: "أصلي" };
  const structured = productStructuredData(
    generic,
    "ar",
    "https://mopc.store",
    [],
  );
  assert.equal(structured?.brand, undefined);
  assert.equal(structured?.manufacturer, undefined);
  assert.ok(
    feedExclusionReasons(generic, "ar", ["/image.jpg"]).includes(
      "brand_unverified",
    ),
  );
});

test("published built-in policies are discoverable and CMS overrides do not duplicate sitemap URLs", async () => {
  const { collectSearchPages } = await import("../src/lib/seo-inventory");
  const pages = collectSearchPages({
    brands: [],
    modelNames: [],
    categories: [],
    guides: [],
    products: [],
    cms: [
      {
        slug: "policies/shipping",
        title: { ar: "الشحن", en: "Delivery" },
        published: true,
      },
    ],
  });
  for (const slug of ["shipping", "returns", "warranty"]) {
    assert.equal(pages.filter((p) => p.path === `/policies/${slug}`).length, 1);
  }
  assert.equal(
    pages.find((p) => p.path === "/policies/shipping")?.title.en,
    "Delivery",
  );
  assert.equal(
    pages.some((p) => p.path === "/policies/privacy"),
    false,
  );
});

test("indexing is enabled only by explicit launch configuration and never for previews", () => {
  assert.equal(indexingApproved({}), false);
  assert.equal(
    indexingApproved({
      STORE_LAUNCH_APPROVED: "true",
      VERCEL_ENV: "production",
    }),
    true,
  );
  assert.equal(
    indexingApproved({ STORE_LAUNCH_APPROVED: "true", VERCEL_ENV: "preview" }),
    false,
  );
});


test("Arabic SEO quality audit flags English-only product names even when nonempty", () => {
  const translated = { ...product, name: { ar: "Oil Filter", en: "Oil Filter" } };
  const result = seoHealthRows([translated], [], [], [], "https://mopc.store")[0];
  assert.equal(result.eligibleAr, false);
  assert.ok(result.issues.includes("missing_arabic_name"));
  assert.equal(result.priority, "P1");
  const valid = seoHealthRows([product], [], [], [], "https://mopc.store")[0];
  assert.ok(!valid.issues.includes("missing_arabic_name"));
});

test("SEO health recognizes compatibility with a known model even when no years are specified", () => {
  const modelOnly = {
    ...product,
    id: "11111111-1111-4111-8111-111111111112",
    specs: { "car_years:astra-j": "" },
  };
  const matching = seoHealthRows(
    [modelOnly],
    [],
    [],
    ["astra-j"],
    "https://mopc.store",
  )[0];
  assert.ok(!matching.issues.includes("unknown_compatibility"));
  const unknownModel = seoHealthRows(
    [modelOnly],
    [],
    [],
    ["other-model"],
    "https://mopc.store",
  )[0];
  assert.ok(unknownModel.issues.includes("unknown_compatibility"));
});

test("orphan vehicle fitment rows cannot falsely clear product compatibility warnings", () => {
  const example = { ...product, id: "orphan-product", specs: {} };
  const orphan = seoHealthRows(
    [example], [],
    [{ product_id: example.id, vehicle_config_id: "missing-config" }],
    ["astra-j"], "https://mopc.store",
    {
      models: [{ id: "astra-j", brand: "opel" }],
      vehicles: [{ id: "known-config", brand: "opel" }],
    },
  )[0];
  assert.ok(orphan.issues.includes("unknown_compatibility"));
  assert.deepEqual(orphan.priorityMakes, []);
  const verified = seoHealthRows(
    [example], [],
    [{ product_id: example.id, vehicle_config_id: "known-config" }],
    ["astra-j"], "https://mopc.store",
    {
      models: [{ id: "astra-j", brand: "opel" }],
      vehicles: [{ id: "known-config", brand: "opel" }],
    },
  )[0];
  assert.ok(!verified.issues.includes("unknown_compatibility"));
  assert.deepEqual(verified.priorityMakes, ["opel"]);
});

test("model-only applications remain eligible for vehicle sitemap pages without invented years", () => {
  assert.equal(hasModelApplication({ "car_years:model-id": "" }, "model-id"), true);
  assert.equal(hasModelApplication({ "car_years:model-id": "2019,2020" }, "model-id"), true);
  assert.equal(hasModelApplication({ "car_years:another": "" }, "model-id"), false);
  const modelPages = collectSitemapFixture();
  assert.ok(modelPages.some((entry) => entry.path === "/brands/opel/astra-j"));
});

function collectSitemapFixture() {
  const modelCounts: Record<string, number> = {
    "opel/astra-j": hasModelApplication({ "car_years:model-id": "" }, "model-id") ? 1 : 0,
  };
  return collectSearchPages({
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل", models: ["astra-j"] }],
    modelNames: [{ brand: "opel", slug: "astra-j", name: { ar: "أسترا J", en: "Astra J" } }],
    categories: [],
    cms: [],
    guides: [],
    products: [],
    modelCounts,
  });
}


test("model-category SEO pages are generated only when catalog fitment inventory exists", async () => {
  const { collectSearchPages } = await import("../src/lib/seo-inventory");
  const pages = collectSearchPages({
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل", models: ["astra-j"] }],
    modelNames: [{ brand: "opel", slug: "astra-j", name: { ar: "أسترا J", en: "Astra J" } }],
    categories: [
      { slug: "filters", name: { ar: "فلاتر", en: "Filters" } },
      { slug: "brakes", name: { ar: "فرامل", en: "Brakes" } },
    ],
    cms: [],
    guides: [],
    products: [],
    modelCounts: { "opel/astra-j": 2 },
    modelCategoryCounts: { "opel/astra-j/filters": 1, "opel/astra-j/brakes": 0 },
  });
  assert.ok(pages.some((page) => page.path === "/brands/opel/astra-j/filters"));
  assert.ok(!pages.some((page) => page.path === "/brands/opel/astra-j/brakes"));
  // Do not create a duplicate landing page when the category has all the model inventory.
  const duplicate = collectSearchPages({
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل", models: ["astra-j"] }],
    modelNames: [{ brand: "opel", slug: "astra-j", name: { ar: "أسترا J", en: "Astra J" } }],
    categories: [{ slug: "filters", name: { ar: "فلاتر", en: "Filters" } }],
    cms: [], guides: [], products: [],
    modelCounts: { "opel/astra-j": 1 },
    modelCategoryCounts: { "opel/astra-j/filters": 1 },
  });
  assert.ok(!duplicate.some((page) => page.path === "/brands/opel/astra-j/filters"));
  const pagesWithoutCounts = collectSearchPages({
    brands: [{ slug: "opel", name: "Opel", ar: "أوبل", models: ["astra-j"] }],
    modelNames: [],
    categories: [{ slug: "filters", name: { ar: "فلاتر", en: "Filters" } }],
    cms: [], guides: [], products: [],
  });
  assert.ok(!pagesWithoutCounts.some((page) => page.path === "/brands/opel/astra-j/filters"));
});

test("XML sitemaps are unpublished in previews and unapproved environments", async () => {
  const { sitemapPublished } = await import("../src/lib/sitemap-visibility");
  assert.equal(sitemapPublished({ STORE_LAUNCH_APPROVED: "true", VERCEL_ENV: "preview", NEXT_PUBLIC_SUPABASE_URL: "https://db.example" }), false);
  assert.equal(sitemapPublished({ STORE_LAUNCH_APPROVED: "false", VERCEL_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: "https://db.example" }), false);
  assert.equal(sitemapPublished({ STORE_LAUNCH_APPROVED: "true", VERCEL_ENV: "production" }), false);
  assert.equal(sitemapPublished({ STORE_LAUNCH_APPROVED: "true", VERCEL_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: "https://db.example" }), true);
});


test("search snippets never promise universal genuine parts or warranties", () => {
  for (const locale of ["ar", "en"] as const) {
    assert.ok(siteCopy[locale].heading.length > 15);
    assert.ok(siteCopy[locale].description.length > 70);
    assert.doesNotMatch(
      siteCopy[locale].heading + " " + siteCopy[locale].description,
      /قطع غيار أصلية|ضمان الوكيل أو المورد|genuine car parts|agent or supplier warranties/i,
    );
  }
});

test("vehicle search RPC respects yearless All model applications", () => {
  const sql = readFileSync("supabase/migrations/20261126144500_fix_yearless_car_model_search.sql", "utf8");
  assert.ok(sql.includes("search_products_by_car"));
  assert.ok(sql.includes("p.specs ? ('car_years:'||m.id)"));
  assert.ok(sql.includes("btrim(coalesce(p.specs->>('car_years:'||m.id),''))=''"));
  assert.ok(sql.includes("p_year::text=any(string_to_array("));
  assert.ok(sql.includes("Unexpected search_products_by_car body"));
  assert.ok(!sql.includes("DELETE FROM public.products"));
  assert.ok(!sql.includes("UPDATE public.products"));
});

test("four-make SEO quality audit is based on saved applications, not product names", () => {
  const namedOnly = { ...product, id: "named-only", name: { ar: "فلتر بيجو 301", en: "Peugeot filter 301" }, specs: {} };
  const modelFit = { ...product, id: "model-fit", specs: { "car_years:peugeot-id": "" } };
  const mgFit = { ...product, id: "mg-fit", specs: {} };
  const result = seoHealthRows([namedOnly, modelFit, mgFit], [],
    [{ product_id: "mg-fit", vehicle_config_id: "mg-vehicle" }],
    ["peugeot-id"], "https://mopc.store", {
      models: [{ id: "peugeot-id", brand: "peugeot" }],
      vehicles: [{ id: "mg-vehicle", brand: "mg" }],
    });
  assert.deepEqual(result[0].priorityMakes, []);
  assert.deepEqual(result[1].priorityMakes, ["peugeot"]);
  assert.deepEqual(result[2].priorityMakes, ["mg"]);
  assert.ok(result[0].issues.includes("unknown_compatibility"));
  assert.ok(!result[1].issues.includes("unknown_compatibility"));
  assert.ok(!result[2].issues.includes("unknown_compatibility"));
});
test("SEO audit highlights untranslated empty product descriptions without overwriting them", () => {
  const r = seoHealthRows([{ ...product, id: "empty-copies",
    description: { ar: "", en: "" } }], [], [], [], "https://mopc.store")[0];
  assert.ok(r.issues.includes("missing_arabic_description"));
  assert.ok(r.issues.includes("missing_english_description"));
});

test("production SEO priority queue keeps verified make filters and flags publish-ready issues", () => {
  assert.equal(seoRemediationPriority({ status: "published", demo: false, eligibleAr: true, issues: ["missing_photos"] }), "P1");
  assert.equal(seoRemediationPriority({ status: "published", demo: false, eligibleAr: true, issues: ["missing_english_translation"] }), "P2");
  assert.equal(seoRemediationPriority({ status: "draft", demo: false, eligibleAr: false, issues: ["missing_photos"] }), "P3");
  const sample = seoHealthRows([product], [], [], [], "https://mopc.store")[0];
  assert.equal(sample.priority, "P1");
  assert.ok(Array.isArray(sample.priorityMakes));
  assert.ok(csvReport([sample]).includes('"priority"'));
});

test("SEO health flags identical published search titles, not shared generic part names", () => {
  const a = {
    ...product, id: "title-a", sku: "SEO-TITLE-A", manufacturer: "Maker A",
    partNumber: "PART-A", name: { ar: "فلتر زيت", en: "Oil filter" },
    seo: undefined,
  };
  const b = {
    ...product, id: "title-b", sku: "SEO-TITLE-B", manufacturer: "Maker B",
    partNumber: "PART-B", name: { ar: "فلتر زيت", en: "Oil filter" },
    seo: undefined,
  };
  const audit = (items: (typeof a)[]) =>
    seoHealthRows(items, [], [], [], "https://mopc.store");
  const distinct = audit([a, b]);
  assert.ok(distinct.every((r) => !r.issues.includes("duplicate_title")),
    "Different maker/part identifiers distinguish real product search titles");
  const manualA = { ...a, seo: { manual: true, title: { ar: "فلتر زيت سيارة", en: "Oil filter for car" } } };
  const manualB = { ...b, seo: { manual: true, title: { ar: "  فلتر   زيت سيارة ", en: "Oil filter for car" } } };
  const collisions = seoHealthRows(
    [manualA, manualB], [], [], [], "https://mopc.store",
  );
  assert.ok(collisions.every((r) => r.issues.includes("duplicate_title")));
  const archived = seoHealthRows(
    [manualA, { ...manualB, status: "draft" as const }],
    [], [], [], "https://mopc.store",
  );
  assert.ok(!archived[0].issues.includes("duplicate_title"),
    "Unpublished products do not cause false positive indexable title collisions");
});

test("private duplicate-product review never merges records and detects catalog differences", () => {
  const base = { ...product, id: "one", manufacturer: "GM", partNumber: "23866812",
    price: 62400, sale: null, specs: {}, sku: "SKU-A" };
  const repeated = { ...base, id: "two", sku: "SKU-B" };
  const differentPart = { ...base, id: "other", partNumber: "23866813" };
  const draft = { ...base, id: "draft", status: "draft" as const };
  const shared = duplicateProductReview([base, repeated, differentPart, draft],
    [{ product_id: "one", path: "same.webp" }, { product_id: "two", path: "same.webp" }],
    [{ product_id: "one", vehicle_config_id: "cap-2020" },
      { product_id: "two", vehicle_config_id: "cap-2020" }]);
  assert.equal(shared.duplicateGroups, 1);
  assert.equal(shared.productRecords, 2);
  assert.equal(shared.groupsWithNoDetectedCatalogDifferences, 1);
  assert.equal(shared.groups[0].reviewStatus, "catalog_data_matches_check_orders_and_links");
  assert.equal(base.sku, "SKU-A", "Audit is read-only");
  const changed = duplicateProductReview([base, { ...repeated, price: 62500 }],
    [{ product_id: "one", path: "same.webp" }, { product_id: "two", path: "different.webp" }],
    [{ product_id: "one", vehicle_config_id: "cap-2020" },
      { product_id: "two", vehicle_config_id: "cap-2021" }]);
  assert.deepEqual(changed.groups[0].differences,
    ["price", "product_images", "vehicle_fitments"]);
  assert.equal(changed.groupsWithCatalogDifferences, 1);
  const refs = duplicateProductReview(
    [base, repeated], [], [],
    [{ product_id: "one" }, { product_id: "one" }, { product_id: "two" }],
    [{ items: [{ id: "two", qty: 1 }, { id: "two", qty: 2 }] },
      { items: [{ id: "one", qty: 1 }] },
      { items: [{ id: "different", qty: 1 }] }, { items: null }],
  );
  assert.equal(refs.groupsWithHistoricalOrderReferences, 1);
  assert.equal(refs.groupsWithSavedCartReferences, 1);
  assert.equal(refs.groups[0].historicalOrderLineCount, 3);
  assert.equal(refs.groups[0].savedCartLineCount, 2);
  assert.equal(refs.groups[0].hasExistingReferences, true);
  assert.deepEqual(refs.groups[0].products.map((p) => p.historicalOrderLineCount), [2, 1]);
  assert.deepEqual(refs.groups[0].products.map((p) => p.savedCartCount), [1, 1]);
  assert.ok(!JSON.stringify(refs).includes("customer"));
  const imported = duplicateProductReview([
    { ...base, family: base.sku, created_at: "2026-11-01T00:00:00Z",
      specs: { public_slug: "old-one-p-one" } },
    { ...repeated, family: repeated.sku, created_at: "2026-10-31T00:00:00Z",
      specs: { public_slug: "old-two-p-two", seo_duplicate_of: "one" } },
  ], [], [], [{ product_id: "one" }]);
  assert.equal(imported.groups[0].suggestedPrimaryId, "one");
  assert.equal(imported.groups[0].suggestedPrimaryReason, "historical_order_reference");
  assert.deepEqual(imported.groups[0].differences, []);
  assert.equal(imported.groupsWithSeoRedirects, 1);
  assert.equal(imported.groups[0].seoAliasRecordCount, 1);
  assert.equal(imported.groups[0].seoRedirectActive, true);
  const withoutOrders = duplicateProductReview([
    { ...base, family: base.sku, created_at: "2026-11-01T00:00:00Z" },
    { ...repeated, family: repeated.sku, created_at: "2026-10-31T00:00:00Z" },
  ], [], []);
  assert.equal(withoutOrders.groups[0].suggestedPrimaryId, "two");
  assert.equal(withoutOrders.groups[0].suggestedPrimaryReason, "oldest_published_catalog_record");


  const route = readFileSync("src/app/api/admin/duplicate-product-review/route.ts", "utf8");
  assert.ok(route.includes("await requireAdmin()"));
  assert.ok(route.indexOf("await requireAdmin()") < route.indexOf("allRows<Product &"));
  assert.ok(route.includes('"Cache-Control": "private, no-store"'));
  assert.ok(route.includes('allRows<DuplicateOrderReference>("order_items", "product_id")'));
  assert.ok(route.includes('allRows<DuplicateSavedCart>("member_carts", "items")'));
  const reviewUi = readFileSync("src/components/admin-duplicate-product-review.tsx", "utf8");
  const adminPage = readFileSync("src/app/admin/page.tsx", "utf8");
  const seoPage = readFileSync("src/components/admin-seo.tsx", "utf8");
  assert.ok(adminPage.includes('await requireAdmin()'));
  assert.ok(adminPage.includes('<AdminSeo view={view} />'));
  assert.ok(seoPage.includes('view === "duplicates"'));
  assert.ok(reviewUi.includes('report.groups.slice(0, 100)'));
  assert.ok(reviewUi.includes('group.historicalOrderLineCount'));
  assert.ok(reviewUi.includes('group.savedCartLineCount'));
  assert.ok(!reviewUi.includes('customer.email'));

});

test("MPN collision warnings only compare indexable published products", () => {
  const a = { ...product, id: "mpn-a", sku: "MPN-A", manufacturer: "GM", partNumber: "12345", price: 10000 };
  const b = { ...a, id: "mpn-b", sku: "MPN-B", name: { ar: "قطعة مختلفة", en: "Different part" } };
  const review = (items: Parameters<typeof seoHealthRows>[0]) => seoHealthRows(items, [], [], [], "https://mopc.store");
  const draft = review([a, { ...b, status: "draft" as const }]);
  assert.ok(!draft[0].issues.includes("mpn_collision_review"));
  const demo = review([a, { ...b, demo: true }]);
  assert.ok(!demo[0].issues.includes("mpn_collision_review"));
  const live = review([a, b]);
  assert.ok(live.every((row) => row.issues.includes("mpn_collision_review")));
});

test("product indexing blocker diagnostics match per-locale eligibility without changing SEO rules", () => {
  const examples = [
    product,
    { ...product, name: { ar: "Oil Filter", en: "Oil Filter" } },
    { ...product, name: { ar: "فلتر زيت", en: "فلتر زيت" } },
    { ...product, manufacturer: "" },
    { ...product, partNumber: "" },
    { ...product, price: -1 },
    { ...product, status: "draft" as const },
    { ...product, demo: true },
  ];
  for (const example of examples) {
    for (const locale of ["ar", "en"] as const) {
      assert.equal(productIndexingBlockers(example, locale).length === 0,
        eligibleProduct(example, locale), locale + ":" + example.name[locale]);
    }
  }
  const englishOnly = productIndexingBlockers(examples[1], "ar");
  assert.ok(englishOnly.includes("missing_arabic_name"));
  const missingMaker = seoHealthRows(
    [{ ...product, manufacturer: "" }], [], [], [], "https://mopc.store",
  )[0];
  assert.ok(missingMaker.indexingBlockersAr.includes("missing_manufacturer"));
  assert.ok(missingMaker.indexingBlockersEn.includes("missing_manufacturer"));
});

test("missing manufacturer explains product index exclusion and is P1", () => {
  const withoutMaker = { ...product, manufacturer: "" };
  const row = seoHealthRows([withoutMaker], [], [], [], "https://mopc.store")[0];
  assert.equal(row.eligibleAr, false);
  assert.equal(row.eligibleEn, false);
  assert.ok(row.issues.includes("missing_manufacturer"));
  assert.equal(row.priority, "P1");
  const valid = seoHealthRows([product], [], [], [], "https://mopc.store")[0];
  assert.ok(!valid.issues.includes("missing_manufacturer"));
});

test("SEO audit flags vague product names but never invents replacements", () => {
  assert.equal(genericCatalogName(" genuine parts "), true);
  assert.equal(genericCatalogName("قطع غيار أصلية"), true);
  assert.equal(genericCatalogName("فلتر زيت أوبل"), false);
  assert.equal(genericCatalogName("Genuine GM thermostat"), false);
  const vague = seoHealthRows(
    [{ ...product, name: { ar: "قطع غيار أصلية", en: "Genuine Parts" } }],
    [], [], [], "https://mopc.store",
  )[0];
  assert.ok(vague.issues.includes("generic_product_name"));
  assert.equal(vague.name, "Genuine Parts");
  const descriptive = seoHealthRows([product], [], [], [], "https://mopc.store")[0];
  assert.ok(!descriptive.issues.includes("generic_product_name"));
  assert.equal(
    seoRemediationPriority({
      status: "published", demo: false, eligibleAr: true,
      issues: ["generic_product_name"],
    }), "P2",
  );
});

test("SEO admin remediation exports honor indexability filters and part number searches", () => {
  const a = { ...product, id: "export-a", sku: "AUDIT-1", partNumber: "OS1360",
    manufacturer: "BGA", name: { ar: "اويل سيل كرنك", en: "Crank seal" } };
  const b = { ...product, id: "export-b", sku: "AUDIT-2", partNumber: "23750331",
    manufacturer: "GM", name: { ar: "Oil Filter", en: "Oil Filter" } };
  const rows = seoHealthRows([a, b], [], [], [], "https://mopc.store");
  const filters = { make: "all", priority: "all", issue: "", query: "",
    indexability: "blocked_ar" };
  assert.deepEqual(filterSeoRemediationRows(rows, filters).map((r) => r.sku), ["AUDIT-2"]);
  const csv = csvReport(filterSeoRemediationRows(rows, filters));
  assert.ok(csv.includes("AUDIT-2"));
  assert.ok(!csv.includes("AUDIT-1"));
  assert.deepEqual(filterSeoRemediationRows(rows, { ...filters, query: "OS1360",
    indexability: "all" }).map((r) => r.sku), ["AUDIT-1"]);
  assert.deepEqual(filterSeoRemediationRows(rows, { ...filters, query: "bga",
    indexability: "all" }).map((r) => r.sku), ["AUDIT-1"]);
  assert.equal(rows[0].partNumber, "OS1360");
  assert.equal(rows[0].manufacturer, "BGA");
});

test("SEO remediation CSV prioritizes linked Chevrolet/Opel/Peugeot/MG over unassigned records", () => {
  const base = seoHealthRows([product], [], [], [], "https://mopc.store")[0];
  const noMake = { ...base, sku: "OTHER", priorityMakes: [], priority: "P1" as const };
  const targetP2 = { ...base, sku: "FOCUS-2", priorityMakes: ["opel"] as typeof base.priorityMakes, priority: "P2" as const };
  const targetP1 = { ...base, sku: "FOCUS-1", priorityMakes: ["mg"] as typeof base.priorityMakes, priority: "P1" as const };
  const source = [noMake, targetP2, targetP1];
  const sorted = sortedSeoRemediationRows(source);
  assert.deepEqual(sorted.map((row) => row.sku), ["FOCUS-1", "FOCUS-2", "OTHER"]);
  assert.equal(source[0].sku, "OTHER", "Export ordering must not mutate dashboard data");
});

test("SEO image audit distinguishes invalid saved references from missing images and locale alt", () => {
  assert.equal(usableImageReference("https://i.postimg.cc/photo.webp"), true);
  assert.equal(usableImageReference("product-photos/a.webp"), true);
  for (const value of ["", "   ", "https://", "http://example.com/image.jpg", "javascript:alert(1)", "../private/file", "/absolute/file"]) {
    assert.equal(usableImageReference(value), false, value);
  }
  const raw = {
    ...product,
    id: "99999999-9999-4999-8999-999999999999",
    price: 10000,
    manufacturer: "GM",
    partNumber: "23753349",
  };
  const report = (images: Parameters<typeof seoHealthRows>[1]) =>
    seoHealthRows([raw], images, [], [], "https://mopc.store")[0];
  const broken = report([{ product_id: raw.id, path: "", alt: { ar: "", en: "" } }]);
  assert.equal(broken.photoCount, 0);
  assert.ok(broken.issues.includes("missing_photos"));
  assert.ok(broken.issues.includes("invalid_image_reference"));
  assert.equal(broken.priority, "P1");
  const partial = report([
    { product_id: raw.id, path: "https://i.postimg.cc/photo.webp", alt: { ar: "قطعة غيار", en: "" } },
    { product_id: raw.id, path: "javascript:invalid", alt: { ar: "قطعة غيار", en: "Spare part" } },
  ]);
  assert.equal(partial.photoCount, 1);
  assert.ok(!partial.issues.includes("missing_photos"));
  assert.ok(partial.issues.includes("invalid_image_reference"));
  assert.ok(partial.issues.includes("missing_image_alt_en"));
  assert.ok(!partial.issues.includes("missing_image_alt_ar"));
  const complete = report([{ product_id: raw.id, path: "part.webp", alt: { ar: "قطعة غيار", en: "Spare part" } }]);
  assert.equal(complete.photoCount, 1);
  assert.ok(!complete.issues.some(issue => issue.startsWith("missing_image") || issue === "invalid_image_reference"));
  // Previous callers that only supplied product_id don't imply an invalid path.
  const legacy = report([{ product_id: raw.id }]);
  assert.equal(legacy.photoCount, 1);
  assert.ok(!legacy.issues.includes("invalid_image_reference"));
  const malformed = report([{ product_id: raw.id, path: "part.webp", alt: { ar: 4 as unknown as string, en: null } }]);
  assert.ok(malformed.issues.includes("missing_image_alt_ar"));
  assert.ok(malformed.issues.includes("missing_image_alt_en"));
  const source = readFileSync("src/lib/seo-health-data.ts", "utf8");
  assert.ok(source.includes('"product_id,path,alt"'));
});

test("metadata descriptions normalize whitespace and stay within the search snippet budget", () => {
  assert.equal(compactMetaDescription("  قطع   غيار\nبيجو\t3008  "), "قطع غيار بيجو 3008");
  assert.equal(compactMetaDescription(undefined), undefined);
  const source = "قطع غيار بيجو 3008 مع مراجعة رقم القطعة والموتور وسنة الصنع. ".repeat(5);
  const snippet = compactMetaDescription(source)!;
  assert.ok(snippet.length <= 160, snippet);
  assert.ok(!/\s{2,}/.test(snippet));
  assert.ok(snippet.endsWith("…"));
});


test("merchant feed orders real photos, includes identifying title fields and excludes products without photos", async () => {
  const { merchantImagesByProduct } = await import("../src/lib/merchant-readiness");
  const { isRemoteImageUrl } = await import("../src/lib/image-links");
  const stocked = { ...product, orderable: true, specs: { stock_status: "in_stock", product_condition: "new" } };
  const images = merchantImagesByProduct([
    { id: "second", product_id: product.id, path: "aabb.jpg", position: 2 },
    { id: "first", product_id: product.id, path: "aacc.jpg", position: 0 },
    { id: "invalid", product_id: product.id, path: "../file", position: -1 },
  ], isRemoteImageUrl).get(product.id)!;
  assert.deepEqual(images, ["/product-media/first", "/product-media/second"]);
  const xml = merchantFeed([{ product: stocked, images }], "ar", "https://mopc.store");
  assert.ok(xml.includes(stocked.partNumber));
  assert.ok(xml.includes("<g:image_link>https://mopc.store/product-media/first</g:image_link>"));
  assert.ok(xml.includes("<g:additional_image_link>https://mopc.store/product-media/second</g:additional_image_link>"));
  assert.equal(merchantFeed([{ product: stocked, images: [] }], "ar", "https://mopc.store").includes("<item>"), false);
  assert.equal(merchantFeed([{ product: { ...stocked, status: "draft" }, images }], "ar", "https://mopc.store").includes("<item>"), false);
});
