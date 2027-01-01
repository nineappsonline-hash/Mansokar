/**
 * Read-only SEO smoke audit against the currently deployed storefront.
 * Ensures search crawlers can discover the sitemap and that indexable product
 * pages contain a canonical and purchasable Offer structured data.
 *
 * npm run seo:live-audit
 * SEO_BASE_URL=https://mopc.store SEO_REPORT_PATH=reports/seo-live.json npm run seo:live-audit
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const origin = new URL(process.env.SEO_BASE_URL || "https://mopc.store").origin;
const output = process.env.SEO_REPORT_PATH || "reports/seo-live.json";
const checks = [];
const sampleSize = 16;
// Prioritize canonical SKUs whose legacy URLs actually appeared in Search Console.
// Never select retired duplicate IDs: they must redirect, not remain in the sitemap.
const indexedProductIds = [
  "3c6a9936-e039-415c-ab64-c6ba9ee855ba", // Thermostat
  "42725f15-86e7-4bed-bf04-daf1c0526a93", // Turbo Intercooler
  "051ea3e7-bd79-4468-909e-fba534d128ef", // Engine Mount
  "69223d8e-aa5c-41e4-aac8-9f7aa6c25b8a", // Vacuum Pump
  "c4c0ce8c-7060-4591-9e4e-64650dfc7f15", // Coolant tank
  "44e8e971-c0d3-4578-a1aa-9dd7ef07d4fa", // Opel Front Brake Pads, historical GSC rich-result issue
  "50bb4df8-1d0c-408e-9fdb-cbff878ce684", // GM Front Brake Pad Kit, canonical survivor of GSC-indexed duplicate
  "ade32b1e-7b8d-429f-b0fc-c443f23be16b",
  "69223d8e-aa5c-41e4-aac8-9f7aa6c25b8a", // Current canonical vacuum pump is not indexed yet // Insignia A coolant pipe, zero-click GSC impressions
];
// These canonical products have first-party Google impressions and recently
// refreshed editorial SEO snippets. Ensure the live HTML exposes them.
const metadataPriorityIds = new Set([
  "051ea3e7-bd79-4468-909e-fba534d128ef",
  "3c6a9936-e039-415c-ab64-c6ba9ee855ba",
  "42725f15-86e7-4bed-bf04-daf1c0526a93",
  "c4c0ce8c-7060-4591-9e4e-64650dfc7f15",
  "44e8e971-c0d3-4578-a1aa-9dd7ef07d4fa",
  "ade32b1e-7b8d-429f-b0fc-c443f23be16b",
]);
const timeoutMs = 20000;
const fail = (label, reason) => checks.push({ label, status: "FAIL", reason });
const pass = (label, note) => checks.push({ label, status: "PASS", note });
const fetchPage = async (path, redirect = "follow") => {
  const response = await fetch(new URL(path, origin), {
    redirect,
    headers: { "User-Agent": "MOPC-SEO-Audit/1.0" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await response.text();
  return { response, body };
};
const inspect = async (label, run) => {
  try { await run(); }
  catch (error) { fail(label, String(error)); }
};
const linkCanonical = (html) => {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  const tag = tags.find((value) => /\brel=["']canonical["']/i.test(value));
  return tag?.match(/\bhref=["']([^"']+)/i)?.[1] || null;
};
const hasNoindex = (html) => /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)
  || /<meta\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html);
const robotsEvidence = (html, response) => ({
  header: response.headers.get("x-robots-tag"),
  metas: (html.match(/<meta\\b[^>]*name=["'](?:robots|googlebot)["'][^>]*>/gi) || [])
    .slice(0, 5).map((tag) => tag.slice(0, 220)),
  otherMetaOrder: (html.match(/<meta\\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["'](?:robots|googlebot)["'][^>]*>/gi) || [])
    .slice(0, 5).map((tag) => tag.slice(0, 220)),
});

const structuredObjects = (html) => {
  const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  return scripts.filter((value) => /\btype=["']application\/ld\+json["']/i.test(value))
    .flatMap((script) => {
      const text = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
      try { const obj = JSON.parse(text); return Array.isArray(obj) ? obj : [obj]; }
      catch { return []; }
    });
};
const productsIn = (obj) => {
  if (!obj || typeof obj !== "object") return [];
  if (Array.isArray(obj)) return obj.flatMap(productsIn);
  const product = obj["@type"] === "Product" || (Array.isArray(obj["@type"]) && obj["@type"].includes("Product"));
  return [...(product ? [obj] : []), ...productsIn(obj["@graph"] || [])];
};

await inspect("root redirect", async () => {
  const { response } = await fetchPage("/", "manual");
  const location = response.headers.get("location");
  if (![301, 308].includes(response.status) || !location || new URL(location, origin).href !== origin + "/ar")
    throw Error(`Expected permanent redirect to /ar, received ${response.status} ${location || ""}`);
  pass("root redirect", "Permanent redirect / -> /ar");
});
await inspect("robots.txt", async () => {
  const { response, body } = await fetchPage("/robots.txt");
  if (response.status !== 200 || !body.includes("Sitemap:") || !body.includes("/sitemap.xml"))
    throw Error(`robots.txt unexpected: HTTP ${response.status}; sitemap reference missing`);
  if (!/Disallow:\s*\/admin/i.test(body))
    throw Error("Administrative area not disallowed in robots.txt");
  if (/User-agent:\s*\*[^]*?Disallow:\s*\/\s*(?:\r?\n|$)/i.test(body.split(/User-agent:\s*(?:GPTBot|Google-Extended)/i)[0]))
    throw Error("All-user-agents rule appears to block the entire storefront");
  pass("robots.txt", "200; sitemap advertised; admin disallowed; public crawl allowed");
});
let sitemapProducts = "";
let sitemapVehicles = "";
await inspect("sitemap index", async () => {
  const { response, body } = await fetchPage("/sitemap.xml");
  if (response.status !== 200 || !body.includes("<sitemapindex") || !body.includes("/sitemaps/products.xml"))
    throw Error(`Missing sitemap index or product sitemap: HTTP ${response.status}`);
  pass("sitemap index", "200; index references product sitemap");
});
await inspect("vehicle sitemap", async () => {
  const { response, body } = await fetchPage("/sitemaps/vehicles.xml");
  if (response.status !== 200 || !body.includes("<urlset") || !body.includes("/brands/"))
    throw Error(`Vehicle sitemap missing or empty: HTTP ${response.status}`);
  sitemapVehicles = body;
  pass("vehicle sitemap", "200; model URLs discoverable in XML");
});
await inspect("product sitemap", async () => {
  const { response, body } = await fetchPage("/sitemaps/products.xml");
  if (response.status !== 200 || !body.includes("<urlset") || !body.includes("/ar/products/"))
    throw Error(`Missing Arabic product URLs: HTTP ${response.status}`);
  sitemapProducts = body;
  pass("product sitemap", "200; Arabic product URLs available");
});
let sitemapGuides = "";
await inspect("guide sitemap", async () => {
  const { response, body } = await fetchPage("/sitemaps/guides.xml");
  if (response.status !== 200 || !body.includes("<urlset") ||
      !body.includes("/ar/guides/oem-and-manufacturer-part-numbers") ||
      !body.includes("/ar/guides/peugeot-2008-3008-parts-check"))
    throw Error(`Guide sitemap is missing priority Arabic guides: HTTP ${response.status}`);
  sitemapGuides = body;
  pass("guide sitemap", "200; OEM and Peugeot guides listed in XML");
});
const recentlyPublishedGuideSlugs = [
  "opel-grandland-crossland-parts-prices",
  "chevrolet-captiva-part-number-check",
  "opel-mokka-parts-check",
  "opel-astra-h-parts-check",
  "chevrolet-malibu-parts-check",
  "opel-astra-j-parts-check",
  "opel-insignia-a-parts-check",
  "chevrolet-cruze-parts-check",
];
const guidePaths = [
  "/ar/guides/oem-and-manufacturer-part-numbers",
  "/ar/guides/peugeot-2008-3008-parts-check",
  ...recentlyPublishedGuideSlugs.flatMap((slug) => ["ar", "en"].map((locale) =>
    `/${locale}/guides/${slug}`)),
];
for (const path of guidePaths) {
  const slug = path.split("/").at(-1);
  await inspect(`guide indexability ${slug}`, async () => {
    const { response, body } = await fetchPage(path);
    if (response.status !== 200) throw Error(`Guide HTTP ${response.status}`);
    if (!sitemapGuides.includes(`<loc>${origin}${path}</loc>`))
      throw Error("Guide not present in XML sitemap");
    const canonical = linkCanonical(body);
    if (!canonical || new URL(canonical, origin).href !== origin + path)
      throw Error(`Guide canonical mismatch: ${canonical}`);
    if (hasNoindex(body) || /\\bnoindex\\b/i.test(response.headers.get("x-robots-tag") || ""))
      throw Error("Guide unexpectedly noindex");
    const article = structuredObjects(body).find((item) => item?.["@type"] === "Article");
    if (!article || article.mainEntityOfPage !== origin + path)
      throw Error("Guide Article structured data missing or canonical mismatch");
    pass(`guide indexability ${slug}`, "200; XML listed; canonical; indexable; Article schema");
  });
}

// Bounded read-only media smoke checks. Never fetch arbitrary URLs from the
// catalog: only the store origin and recognized public image CDNs are allowed.
const trustedImageHost = (url) => {
  const host = url.hostname.toLowerCase();
  return url.protocol === "https:" && !url.username && !url.password &&
    (url.origin === origin || host === "i.postimg.cc" ||
      host.endsWith(".supabase.co") || host.endsWith(".r2.dev") ||
      host === "imagedelivery.net" || host.endsWith(".imagedelivery.net") ||
      host.endsWith(".cloudinary.com"));
};
const xmlImageUrls = [...new Set(
  [...sitemapProducts.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)]
    .map((match) => match[1].replaceAll("&amp;", "&")),
)];
const sampledImageUrls = xmlImageUrls.filter((value) => {
  try { return trustedImageHost(new URL(value)); } catch { return false; }
}).slice(0, 6);
if (xmlImageUrls.length && !sampledImageUrls.length)
  fail("image sitemap sample", "No image URLs on recognized public media hosts");
for (const [index, url] of sampledImageUrls.entries()) {
  await inspect(`product image ${index + 1}`, async () => {
    const response = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "MOPC-SEO-Audit/1.0", Range: "bytes=0-1023" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Limit bandwidth: only status/headers are required for this smoke test.
    await response.body?.cancel();
    if (![200, 206].includes(response.status))
      throw Error(`Image HTTP ${response.status}: ${new URL(url).hostname}`);
    const contentType = response.headers.get("content-type") || "";
    if (!/^image\/(?:jpeg|png|webp|gif|avif|svg\+xml)(?:\s*;|$)/i.test(contentType))
      throw Error(`Unexpected image content type: ${contentType || "(missing)"}`);
    pass(`product image ${index + 1}`, `${response.status}; ${contentType}; ${new URL(url).hostname}`);
  });
}

// Check verified post-deduplication redirects for Google-indexed legacy SKUs.
// A redirect alone is not enough: its destination must be crawlable and canonical.
const legacyProductRedirects = [
  ["ar", "thermostat-gm-p-dd33f9e5-f912-4b77-b474-5114fb4c4192", "thermostat-gm-p-3c6a9936-e039-415c-ab64-c6ba9ee855ba"],
  ["en", "turbo-intercooler-gm-p-1f840aa9-ea09-4d10-b996-2282152fb18a", "turbo-intercooler-gm-p-42725f15-86e7-4bed-bf04-daf1c0526a93"],
  ["en", "engine-mount-gm-p-c22fe3b5-9481-438d-b9e4-66934a019674", "engine-mount-gm-p-051ea3e7-bd79-4468-909e-fba534d128ef"],
  ["en", "front-brake-pad-kit-gm-p-ca952d44-fa00-4638-ab40-46623e1274c3", "front-brake-pad-kit-gm-p-50bb4df8-1d0c-408e-9fdb-cbff878ce684"],
  ["en", "vacuum-pump-gm-p-b4e084f5-ba96-4fe2-a897-f715511a6816", "vacuum-pump-gm-p-69223d8e-aa5c-41e4-aac8-9f7aa6c25b8a"],
  ["en", "rear-brake-pad-kit-gm-p-c08cd07d-d6d3-45e2-b18b-1cf481ced25b", "rear-brake-pad-kit-gm-p-0182b757-b427-457f-b28d-e49f0190a6a7"],
  ["en", "fuel-injectors-gm-p-c6d74820-01e1-433b-be48-9f187a956286", "fuel-injectors-gm-p-8217ec55-b3fe-46bf-8abe-b4a5cc6a28d2"],
  ["ar", "left-trunk-strut-gm-p-a3b45462-904d-4aab-8a01-94695986cacd", "left-trunk-strut-gm-p-54c907f5-5846-42b7-b27f-9a4e14e28f72"],
];
// Audit every retired ID for sitemap contamination on every run, while
// rotating a bounded live 308 + canonical sample to avoid 119 extra HTTP
// requests per deployment. The aliases are the production redirect source.
const aliasSource = readFileSync(new URL("../src/lib/duplicate-product-aliases.ts", import.meta.url), "utf8");
const aliasBlock = aliasSource.match(/export const DUPLICATE_PRODUCT_ALIASES:[\s\S]*?Object\.freeze\(\{([\s\S]*?)\}\);/);
const allRetiredAliases = aliasBlock
  ? [...aliasBlock[1].matchAll(/"([0-9a-f-]{36})": "([-a-z0-9]+)"/g)]
      .map((m) => ({ id: m[1], target: m[2] }))
      .sort((a, b) => a.id.localeCompare(b.id))
  : [];
if (allRetiredAliases.length < 100) {
  fail("consolidated alias registry", `Expected ≥100 verified aliases, got ${allRetiredAliases.length}`);
} else {
  const leaking = allRetiredAliases.filter(({ id }) => sitemapProducts.includes(`-p-${id}</loc>`));
  if (leaking.length) {
    fail("retired SKU sitemap exclusion", `Retired IDs in product sitemap: ${leaking.slice(0, 8).map((item) => item.id).join(", ")}`);
  } else {
    pass("retired SKU sitemap exclusion", `${allRetiredAliases.length} merged product IDs absent from XML sitemap`);
  }
  const rotationSize = 12;
  const dayIndex = Math.floor(Date.now() / 86400000);
  const offset = (dayIndex * rotationSize) % allRetiredAliases.length;
  const rotating = [
    ...allRetiredAliases.slice(offset, offset + rotationSize),
    ...allRetiredAliases.slice(0, Math.max(0, offset + rotationSize - allRetiredAliases.length)),
  ];
  const known = new Set(legacyProductRedirects.map(([locale, oldSlug]) =>
    `${locale}/${oldSlug.slice(-36)}`));
  for (const { id, target } of rotating) {
    // Any -p-<UUID> permalink must resolve to its recorded surviving SKU.
    // This synthetic readable prefix tests the same actual ID-based routing
    // used by historical product permalinks without guessing old slug text.
    const locale = dayIndex % 2 ? "ar" : "en";
    if (!known.has(`${locale}/${id}`))
      legacyProductRedirects.push([locale, `retired-product-p-${id}`, target]);
  }
}
for (const [locale, oldSlug, currentSlug] of legacyProductRedirects) {
  await inspect(`legacy SKU redirect ${oldSlug}`, async () => {
    const oldPath = `/${locale}/products/${oldSlug}`;
    const currentPath = `/${locale}/products/${currentSlug}`;
    // Sitemaps must advertise the surviving SKU and never the duplicate.
    if (sitemapProducts) {
      if (sitemapProducts.includes(`<loc>${origin}${oldPath}</loc>`))
        throw Error(`Retired duplicate still listed in XML sitemap: ${oldPath}`);
      if (!sitemapProducts.includes(`<loc>${origin}${currentPath}</loc>`))
        throw Error(`Canonical target missing from XML sitemap: ${currentPath}`);
    }
    const { response } = await fetchPage(oldPath + "?utm_source=seo-audit", "manual");
    const location = response.headers.get("location");
    if (response.status !== 308 || !location)
      throw Error(`Expected HTTP 308 from ${oldPath}; got ${response.status}`);
    const redirected = new URL(location, origin);
    if (redirected.origin !== origin || redirected.pathname !== currentPath ||
        redirected.searchParams.get("utm_source") !== "seo-audit")
      throw Error(`Wrong redirect target: ${location}`);
    const { response: target, body } = await fetchPage(currentPath);
    if (target.status !== 200) throw Error(`Canonical SKU HTTP ${target.status}`);
    const canonical = linkCanonical(body);
    if (!canonical || new URL(canonical, origin).href !== origin + currentPath)
      throw Error(`Canonical SKU has wrong rel=canonical: ${canonical}`);
    if (hasNoindex(body) || /\bnoindex\b/i.test(target.headers.get("x-robots-tag") || ""))
      throw Error("Canonical SKU is noindex");
    const products = structuredObjects(body).flatMap(productsIn);
    if (!products.length || !products.every((product) => product.url === origin + currentPath))
      throw Error("Canonical SKU Product JSON-LD URL missing or mismatched");
    pass(`legacy SKU redirect ${oldSlug}`, "308; query preserved; canonical target 200; indexable Product JSON-LD");
  });
}

await inspect("Arabic homepage canonical", async () => {
  const { response, body } = await fetchPage("/ar");
  const canonical = linkCanonical(body);
  if (response.status !== 200 || (canonical && new URL(canonical, origin).href !== origin + "/ar"))
    throw Error(`Homepage status or canonical unexpected: ${response.status}, ${canonical}`);
  if (!canonical) throw Error("Homepage canonical missing");
  if (hasNoindex(body) || /\bnoindex\b/i.test(response.headers.get("x-robots-tag") || ""))
    { console.error("ROBOTS EVIDENCE Arabic homepage", JSON.stringify(robotsEvidence(body, response))); throw Error("Arabic homepage unexpectedly noindex"); }
  pass("Arabic homepage canonical", "200; /ar canonical; indexable");
});
// Crawl a bounded bilingual sample of actual model pages advertised by XML.
const modelSitemapUrls = [...new Set(
  [...sitemapVehicles.matchAll(/<loc>(https?:\/\/[^<]*\/(?:ar|en)\/brands\/[^<]+)<\/loc>/g)]
    .map((match) => match[1].replaceAll("&amp;", "&"))
    .filter((url) => {
      const pathname = new URL(url).pathname;
      return new URL(url).origin === origin &&
        /^\/(?:ar|en)\/brands\/[^/]+\/[^/]+$/.test(pathname);
    }),
)];
// Visibility baseline: only count make/model pages actually published in the live sitemap.
const priorityBrands = ["chevrolet", "opel", "peugeot", "mg"];
const sitemapVehicleUrls = [...sitemapVehicles.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((match) => match[1].replaceAll("&amp;", "&"))
  .filter((url) => { try { return new URL(url).origin === origin; } catch { return false; } });
const brandCoverage = Object.fromEntries(priorityBrands.map((make) => {
  const paths = sitemapVehicleUrls.map((url) => new URL(url).pathname);
  const count = (locale, depth) => paths.filter((path) =>
    path.startsWith("/" + locale + "/brands/" + make + "/") &&
    path.split("/").length === depth).length;
  return [make, {
    brandLandingAr: paths.includes("/ar/brands/" + make),
    brandLandingEn: paths.includes("/en/brands/" + make),
    modelsAr: count("ar", 5),
    modelsEn: count("en", 5),
    modelCategoryPagesAr: count("ar", 6),
    modelCategoryPagesEn: count("en", 6),
  }];
}));
for (const [make, coverage] of Object.entries(brandCoverage))
  console.log("PRIORITY BRAND " + make + ": " + JSON.stringify(coverage));
// Check each priority make in Arabic and English, not just the first Chevrolet pages.
const modelSample = [
  ...new Set(priorityBrands.flatMap((make) =>
    (["ar", "en"]).flatMap((locale) =>
      modelSitemapUrls.filter((url) =>
        new URL(url).pathname.startsWith(`/${locale}/brands/${make}/`)
      ).slice(0, 1),
    ),
  )),
].slice(0, sampleSize);
if (sitemapVehicles && !modelSample.length)
  fail("vehicle samples", "Vehicle sitemap contains no model landing pages");
let modelPagesPassed = 0;
for (const url of modelSample) {
  const path = new URL(url).pathname;
  await inspect(`model landing ${path}`, async () => {
    const { response, body } = await fetchPage(url);
    if (response.status !== 200) throw Error(`Model HTTP ${response.status}`);
    const canonical = linkCanonical(body);
    if (!canonical || new URL(canonical, origin).href !== url)
      throw Error(`Model canonical mismatch: ${canonical}`);
    if (hasNoindex(body) || /\bnoindex\b/i.test(response.headers.get("x-robots-tag") || ""))
      { console.error("ROBOTS EVIDENCE Model", JSON.stringify(robotsEvidence(body, response))); throw Error("Model unexpectedly noindex"); }
    const collection = structuredObjects(body).find((item) =>
      item?.["@type"] === "CollectionPage" && item?.mainEntity?.["@type"] === "ItemList"
    );
    if (!collection || !Array.isArray(collection.mainEntity.itemListElement) ||
        collection.mainEntity.itemListElement.length === 0)
      throw Error("No valid CollectionPage / nonempty ItemList JSON-LD");
    if (!collection.mainEntity.itemListElement.every((item) =>
      item["@type"] === "ListItem" && item.position > 0 &&
      /^https:\/\/mopc\.store\/(?:ar|en)\/products\//.test(item.url || "")
    )) throw Error("Model ItemList contains invalid product links");
    modelPagesPassed++;
    pass(`model landing ${path}`, "200; canonical; indexable; populated CollectionPage");
  });
}

const matches = [...sitemapProducts.matchAll(/<loc>(https?:\/\/[^<]*\/(?:ar|en)\/products\/[^<]+)<\/loc>/g)]
  .map((match) => match[1].replaceAll("&amp;", "&"))
  .filter((url) => new URL(url).origin === origin);
const unique = [...new Set(matches)];
const indexed = indexedProductIds.flatMap((id) =>
  unique.filter((url) => url.endsWith(`-p-${id}`)),
);
// Deploy smoke stays tiny. Scheduled sweep rotates through the complete
// published product sitemap, in both languages, without fetching every page
// during every deployment. Each UTC day advances by the scheduled batch size.
const requestedSweepSize = Number(process.env.SEO_SWEEP_SIZE || sampleSize);
const effectiveSampleSize = Number.isSafeInteger(requestedSweepSize) &&
  requestedSweepSize >= sampleSize && requestedSweepSize <= 100
  ? requestedSweepSize : sampleSize;
const sweepDay = Math.floor(Date.now() / 86400000);
const reservedProductUrls = [...new Set([
  ...indexed,
  ...unique.filter((url) => new URL(url).pathname.startsWith("/ar/products/")).slice(0, 2),
  ...unique.filter((url) => new URL(url).pathname.startsWith("/en/products/")).slice(0, 2),
])];
// Advance by the *rotating* slots, not by the total including fixed priority
// checks, or a fresh daily batch leaves unvisited gaps between windows.
const rotatingSlots = Math.max(1, effectiveSampleSize - Math.min(
  reservedProductUrls.length, effectiveSampleSize,
));
const sweepOffset = unique.length
  ? ((sweepDay * rotatingSlots) % unique.length) : 0;
const rotatingProductUrls = unique.slice(sweepOffset).concat(unique.slice(0, sweepOffset));
const sampleUrls = [...new Set([
  ...reservedProductUrls,
  ...rotatingProductUrls,
])].slice(0, effectiveSampleSize);
let sampled = 0;
for (const url of sampleUrls) {
  const label = `product markup ${new URL(url).pathname.split("/").at(-1)}`;
  await inspect(label, async () => {
    const { response, body } = await fetchPage(url);
    if (response.status !== 200) throw Error(`Product HTTP ${response.status}`);
    const canonical = linkCanonical(body);
    if (!canonical || new URL(canonical, origin).href !== url) throw Error(`Canonical mismatch ${canonical}`);
    if (hasNoindex(body) || /\bnoindex\b/i.test(response.headers.get("x-robots-tag") || ""))
      { console.error("ROBOTS EVIDENCE Product", JSON.stringify(robotsEvidence(body, response))); throw Error("Product unexpectedly noindex"); }
    const products = structuredObjects(body).flatMap(productsIn);
    if (!products.length) throw Error("No valid Product JSON-LD found");
    // A single valid Offer cannot hide another broken Product snippet.
    // Check every Product on the canonical indexed SKU page, not just one.
    if (!products.every((product) =>
      product.url === url &&
      product.offers?.["@type"] === "Offer" &&
      product.offers.url === url &&
      product.offers.priceCurrency === "EGP" &&
      Number.isFinite(Number(product.offers.price)) &&
      Number(product.offers.price) > 0
    )) throw Error("A Product snippet is missing a valid canonical EGP Offer; check orderability vs markup");
    if ([...metadataPriorityIds].some((id) => url.endsWith(`-p-${id}`))) {
      const title = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
      const descriptionTag = (body.match(/<meta\b[^>]*>/gi) || []).find((tag) =>
        /\bname=["']description["']/i.test(tag));
      const description = descriptionTag?.match(/\bcontent=["']([^"']*)/i)?.[1]?.trim() || "";
      const reference = products[0].mpn;
      if (title.length < 15 || title.length > 175 || description.length < 55 ||
          description.length > 180 || !reference ||
          !title.includes(reference) || !description.includes(reference))
        throw Error(`Priority product search title or description missing reference ${reference}; lengths ${title.length}/${description.length}`);
    }
    sampled++;
    pass(label, `200; canonical; indexable; ${products.length} valid Product/Offer EGP snippet(s)`);
  });
}
if (!matches.length) fail("product samples", "No Arabic products in sitemap to sample");

const report = {
  measuredAt: new Date().toISOString(), origin,
  note: "Read-only HTTP checks. Google URL Inspection is separate, and indexed snapshots can lag the live website.",
  brandCoverage,
  modelPagesPassed, modelPagesAttempted: modelSample.length,
  productUrlsInSitemap: unique.length,
  sweepSize: effectiveSampleSize, rotatingSlots, sweepOffset,
  eligibleProductSamplesPassed: sampled, eligibleProductSamplesAttempted: sampleUrls.length,
  checks,
};
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(report, null, 2));
console.log(checks.map((x) => `[${x.status}] ${x.label}: ${x.reason || x.note}`).join("\n"));
console.log(`SEO live report written: ${output}`);
if (checks.some((x) => x.status === "FAIL")) process.exitCode = 1;
