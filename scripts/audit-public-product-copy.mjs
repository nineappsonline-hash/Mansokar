#!/usr/bin/env node
/** Read-only public sitemap product-copy audit; no database writes. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
const origin = new URL(process.env.SEO_BASE_URL || "https://mopc.store").origin;
const output = process.env.SEO_PRODUCT_COPY_REPORT || "reports/product-copy-review.json";
const csvOutput = process.env.SEO_PRODUCT_COPY_CSV || "reports/product-copy-review.csv";
const pairsOutput = process.env.SEO_DUPLICATE_PAIRS_CSV || "reports/product-duplicate-pairs.csv";
const limit = Math.max(1, Math.min(2000, Number(process.env.SEO_PRODUCT_COPY_SAMPLE || 150)));
const get = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": "MOPC-Public-SEO-Copy-Audit/1.0" } });
  return { response, html: await response.text() };
};
const sitemap = await get(origin + "/sitemaps/products.xml");
if (sitemap.response.status !== 200 || !sitemap.html.includes("<urlset")) throw Error("Invalid product sitemap");
const decode = (s) => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&apos;", "'");
const urls = [...new Set([...sitemap.html.matchAll(/<loc>\s*([^<]+)<\/loc>/g)]
 .map((m) => decode(m[1].trim())).filter((s) => {
   try { const u = new URL(s); return u.origin === origin && /^\/ar\/products\/[-a-z0-9]+$/i.test(u.pathname); }
   catch { return false; }
 }))].sort();
// Always include generic-looking legacy slugs in the read-only audit. A
// stratified sample alone may miss the exact products already visible in GSC.
const priority = urls.filter((url) => /\/genuine-parts?-p-|\/spare-parts?-p-/i.test(url))
  .slice(0, limit);
const prioritized = new Set(priority);
const others = urls.filter((url) => !prioritized.has(url));
const remaining = Math.max(0, limit - priority.length);
const sampled = others.length <= remaining ? others : Array.from({ length: remaining },
  (_, i) => others[Math.floor(i * others.length / remaining)]);
const selected = [...priority, ...sampled];
const generic = new Set(["genuine parts", "genuine part", "spare parts",
 "spare part", "قطع غيار", "قطع غيار اصلية", "قطع غيار أصلية"]);
const normalize = (s) => s.normalize("NFKC").trim().toLocaleLowerCase().replace(/[\s._–—-]+/g, " ");
const tags = (html, tag) => [...html.matchAll(new RegExp("<" + tag + "\\b[^>]*>", "gi"))].map((m) => m[0]);
const attr = (tag, key) => tag.match(new RegExp("\\b" + key + "\\s*=\\s*([\"'])(.*?)\\1", "i"))?.[2];
const meta = (html, name) => tags(html, "meta").find((tag) =>
  [attr(tag, "name"), attr(tag, "property")].some((s) => s?.toLowerCase() === name));
const productSchema = (html) => {
  for (const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const json = JSON.parse(script[1]);
      const candidates = Array.isArray(json) ? json : [json, ...(json["@graph"] || [])];
      const product = candidates.find((p) => p?.["@type"] === "Product" ||
        (Array.isArray(p?.["@type"]) && p["@type"].includes("Product")));
      if (product) return product;
    } catch { /* Invalid JSON-LD is tracked as missing product schema. */ }
  }
  return null;
};
const result = [];
let next = 0;
await Promise.all(Array.from({ length: Math.min(3, selected.length) }, async () => {
  while (next < selected.length) {
    const url = selected[next++];
    const row = { url, status: 0, name: "", brand: "", mpn: "", sku: "", title: "", description: "", price: "", currency: "", availability: "", condition: "", imageUrls: [], issues: [] };
    try {
      const { response, html } = await get(url);
      row.status = response.status;
      const p = productSchema(html);
      row.name = typeof p?.name === "string" ? p.name : "";
      row.brand = typeof p?.brand?.name === "string" ? p.brand.name : "";
      row.mpn = typeof p?.mpn === "string" ? p.mpn : "";
      row.sku = typeof p?.sku === "string" ? p.sku : "";
      const offer = Array.isArray(p?.offers) ? p.offers[0] : p?.offers;
      row.price = offer?.price === undefined ? "" : String(offer.price);
      row.currency = typeof offer?.priceCurrency === "string" ? offer.priceCurrency : "";
      row.availability = typeof offer?.availability === "string" ? offer.availability : "";
      row.condition = typeof offer?.itemCondition === "string" ? offer.itemCondition : "";
      row.imageUrls = (Array.isArray(p?.image) ? p.image : p?.image ? [p.image] : [])
        .filter((value) => typeof value === "string").sort();

      const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
      const description = attr(meta(html, "description") || "", "content") || "";
      row.title = title;
      row.description = description;
      const canonical = tags(html, "link").find((tag) => attr(tag, "rel")?.toLowerCase() === "canonical");
      if (response.status !== 200) row.issues.push("http_" + response.status);
      if (!title) row.issues.push("missing_title");
      if (!description) row.issues.push("missing_description");
      if (!canonical || attr(canonical, "href") !== url) row.issues.push("canonical_mismatch");
      if (!p) row.issues.push("missing_product_schema");
      if (p && !row.name) row.issues.push("missing_schema_name");
      if (p && !row.mpn) row.issues.push("missing_schema_mpn");
      if (row.name && generic.has(normalize(row.name))) row.issues.push("generic_product_name");
      if (row.name && !/[\u0600-\u06ff]/u.test(row.name)) row.issues.push("arabic_schema_name_untranslated");
      if (description && description.length < 65) row.issues.push("thin_meta_description");
    } catch (error) { row.issues.push("fetch_inconclusive"); row.note = String(error); }
    result.push(row);
  }
}));
// Detect exact metadata duplication among successful pages in the same
// sample. These are review flags, not automatic claims of duplicate products.
const duplicateTitleGroups = [];
const duplicatePairs = [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (const field of ["title", "description"]) {
  const groups = new Map();
  for (const row of result) {
    if (row.status !== 200 || !row[field]) continue;
    const normalized = normalize(row[field]);
    if (normalized.length < 15) continue;
    const group = groups.get(normalized) || [];
    group.push(row);
    groups.set(normalized, group);
  }
  for (const [value, group] of groups) {
    if (group.length < 2) continue;
    for (const row of group)
      row.issues.push(field === "title" ? "duplicate_meta_title" : "duplicate_meta_description");
    if (field === "title") {
      const references = [...new Set(group.map((r) =>
        [normalize(r.brand || ""), normalize(r.mpn || "")].join("|")))];
      const classification = references.length === 1
        ? "same_recorded_mpn_review" : "different_recorded_mpn_title_collision";
      const comparisons = {
        samePublicPrice: group.every((r) => r.price === group[0].price && r.currency === group[0].currency),
        samePublicAvailability: group.every((r) => r.availability === group[0].availability),
        samePublicCondition: group.every((r) => r.condition === group[0].condition),
        samePublicImages: group.every((r) => same(r.imageUrls, group[0].imageUrls)),
        samePublicProductDescription: group.every((r) => r.description === group[0].description),
      };
      const differences = Object.entries(comparisons).filter(([, equal]) => !equal).map(([key]) => key);
      const publicReviewStatus = differences.length
        ? "public_fields_differ_review_before_any_canonical_change"
        : "public_fields_match_private_data_still_unverified";
      duplicateTitleGroups.push({
        title: group[0].title, count: group.length, classification,
        publicReviewStatus, differences, comparisons,
        references: group.map((r) => ({ url:r.url, sku:r.sku, mpn:r.mpn, brand:r.brand,
          price:r.price, currency:r.currency, availability:r.availability, condition:r.condition,
          imageCount:r.imageUrls.length })),
      });
      if (group.length === 2) duplicatePairs.push({
        title:group[0].title, classification, publicReviewStatus, differences,
        first:group[0], second:group[1],
      });
      for (const row of group) row.issues.push(classification);
    }
  }
}
const issues = result.flatMap((r) => r.issues);
const counts = Object.fromEntries([...new Set(issues)].sort()
  .map((issue) => [issue, issues.filter((s) => s === issue).length]));
const review = result.filter((r) => r.issues.length).sort((a, b) =>
  Number(b.issues.includes("generic_product_name")) - Number(a.issues.includes("generic_product_name")) ||
  b.issues.length - a.issues.length || a.url.localeCompare(b.url));
const report = { checkedAt:new Date().toISOString(), totalArabicProducts:urls.length,
  duplicateTitleGroups, duplicatePairs,
  sampled: selected.length, prioritizedGenericSlugs: priority.length,
  complete: urls.length === selected.length,
  counts, results:result, note:"Public page data only; verify item identity and fitment with merchant before editing." };
mkdirSync(dirname(output), { recursive:true });
mkdirSync(dirname(csvOutput), { recursive:true });
mkdirSync(dirname(pairsOutput), { recursive:true });
writeFileSync(output, JSON.stringify(report, null, 2));
const cell = (v) => '"' + String(v ?? "").replaceAll('"', '""').replace(/^[=+@-]/, "'$&") + '"';
const table = [["url","name","brand","mpn","sku","title","description","http_status","issues","note"],
  ...review.map((r) => [r.url,r.name,r.brand,r.mpn,r.sku,r.title,r.description,r.status,r.issues.join(" | "),r.note || ""])];
writeFileSync(csvOutput, "\ufeff" + table.map((row) => row.map(cell).join(",")).join("\r\n"));
const pairTable = [["first_url","second_url","first_sku","second_sku","manufacturer","mpn",
  "first_price","second_price","currency","first_availability","second_availability",
  "first_condition","second_condition","first_image_count","second_image_count",
  "public_review_status","differing_public_fields","title"],
  ...duplicatePairs.map((pair) => [pair.first.url,pair.second.url,pair.first.sku,pair.second.sku,
    pair.first.brand,pair.first.mpn,pair.first.price,pair.second.price,pair.first.currency,
    pair.first.availability,pair.second.availability,pair.first.condition,pair.second.condition,
    pair.first.imageUrls.length,pair.second.imageUrls.length,pair.publicReviewStatus,
    pair.differences.join(" | "),pair.title])];
writeFileSync(pairsOutput, "\ufeff" + pairTable.map((row) => row.map(cell).join(",")).join("\r\n"));
console.log(JSON.stringify({ checkedAt:report.checkedAt, totalArabicProducts:urls.length,
  sampled:selected.length, prioritizedGenericSlugs:priority.length, reviewRows:review.length, counts,
  duplicateTitleGroups:duplicateTitleGroups.length,
  duplicatePairs:duplicatePairs.length,
  pairsWithPublicDifferences:duplicatePairs.filter((pair) => pair.differences.length).length,
  duplicateTitleGroupsPreview:duplicateTitleGroups.slice(0, 10).map((g) => ({ title:g.title, count:g.count, classification:g.classification, references:g.references.slice(0,4) })),
  sampleReview:review.slice(0, 15).map((r) => ({url:r.url,name:r.name,mpn:r.mpn,issues:r.issues})) }, null, 2));
if (!urls.length) process.exitCode = 1;
