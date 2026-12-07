#!/usr/bin/env node
/** Weekly, read-only post-consolidation SEO health monitoring on production. */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const origin = process.env.SEO_BASE_URL || "https://mopc.store";
const aliasesPath = process.env.SEO_ALIASES_FILE || "production/src/lib/duplicate-product-aliases.ts";
const text = readFileSync(aliasesPath, "utf8");
function readMap(name) {
  const start = text.indexOf("export const " + name);
  if (start === -1) throw Error("Missing alias map " + name);
  const chunk = text.slice(start);
  const match = chunk.match(/Object\.freeze\((\{[\s\S]*?\})\);/);
  if (!match) throw Error("Cannot read map " + name);
  return JSON.parse(match[1]);
}
const aliases = readMap("DUPLICATE_PRODUCT_ALIASES");
const legacySlugs = readMap("LEGACY_DUPLICATE_PRODUCT_SLUGS");
if (Object.keys(aliases).length !== 119) throw Error("Consolidation mapping count changed: manual review required");
const oldSlugs = new Map();
for (const [slug, canonical] of Object.entries(legacySlugs)) {
  const id = Object.entries(aliases).find(([, value]) => value === canonical)?.[0];
  if (id && !oldSlugs.has(id)) oldSlugs.set(id, slug);
}
const fetchSafe = async (path) => {
  const url = new URL(path, origin);
  const response = await fetch(url, {
    redirect: "manual", signal: AbortSignal.timeout(18000),
    headers: { "User-Agent": "MOPC-SEO-Consolidation-Monitor/1.0" },
  });
  return response;
};
const sitemapResponse = await fetchSafe("/sitemaps/products.xml");
if (sitemapResponse.status !== 200) throw Error("Product sitemap HTTP " + sitemapResponse.status);
const xml = await sitemapResponse.text();
if (!xml.includes("<urlset")) throw Error("Product sitemap is not an XML URL set");
const sitemap = new Set([...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)]
  .map((m) => m[1].replaceAll("&amp;", "&").trim()));
const results = [];
const allIds = Object.entries(aliases);
let next = 0;
await Promise.all(Array.from({length: 5}, async () => {
  while (next < allIds.length) {
    const [oldId, canonical] = allIds[next++];
    const legacySlug = oldSlugs.get(oldId);
    const report = { oldId, canonical, legacySlug, checks: [], issues: [] };
    try {
      for (const locale of ["ar", "en"]) {
        const canonicalUrl = origin + "/" + locale + "/products/" + canonical;
        const aliasPath = "/" + locale + "/products/" + (legacySlug || "legacy-p-" + oldId);
        const oldUrl = origin + aliasPath;
        const redirect = await fetchSafe(aliasPath);
        const destination = redirect.headers.get("location");
        const correct = redirect.status === 308 && destination &&
          new URL(destination, origin).href === canonicalUrl;
        report.checks.push({ locale, source:oldUrl, status:redirect.status, correct });
        if (!correct) report.issues.push("redirect_" + locale);
        if (sitemap.has(oldUrl)) report.issues.push("alias_still_in_sitemap_" + locale);
        if (locale === "ar" && !sitemap.has(canonicalUrl))
          report.issues.push("arabic_canonical_missing_from_sitemap");
      }
    } catch (error) {
      report.issues.push("fetch_inconclusive");
      report.error = String(error);
    }
    results.push(report);
  }
}));
const issueCounts = {};
for (const result of results) for (const issue of result.issues)
  issueCounts[issue] = (issueCounts[issue] || 0) + 1;
const summary = {
  checkedAt: new Date().toISOString(),
  sitemapUrls: sitemap.size,
  aliasGroups: allIds.length,
  checkedRedirects: results.reduce((sum, row) => sum + row.checks.length, 0),
  redirectsCorrect: results.reduce((sum, row) => sum + row.checks.filter((c) => c.correct).length, 0),
  groupsWithIssues: results.filter((r) => r.issues.length).length,
  issues: issueCounts,
  note: "Live HTTP/sitemap checks, not proof of Google's reindexing. Google Search Console inspection is a separate historical status.",
  results: results.sort((a,b) => a.oldId.localeCompare(b.oldId)),
};
mkdirSync("reports", { recursive: true });
writeFileSync("reports/duplicate-seo-monitor.json", JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ ...summary, results: summary.results.filter((r) => r.issues.length).slice(0, 10) }, null, 2));
if (summary.groupsWithIssues > 0 || summary.checkedRedirects !== 238) process.exitCode = 1;
