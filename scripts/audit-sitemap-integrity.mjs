#!/usr/bin/env node
/**
 * Bounded, read-only sitemap integrity monitor.
 * SEO_BASE_URL=https://mopc.store SEO_MAX_URLS=500 node scripts/audit-sitemap-integrity.mjs
 * A partial crawl is clearly reported; it is never labeled a full audit.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const origin = new URL(process.env.SEO_BASE_URL || "https://mopc.store").origin;
const reportPath = process.env.SEO_SITEMAP_REPORT_PATH || "reports/sitemap-integrity.json";
const requestedMaxUrls = Number(process.env.SEO_MAX_URLS || 500);
const maxUrls = Number.isSafeInteger(requestedMaxUrls)
  ? Math.max(1, Math.min(2000, requestedMaxUrls)) : 500;
const timeout = 15000;
const errors = [];
const seen = new Set();
const records = [];
const alternateReferences = [];
const xmlAttribute = (tag, name) => {
  const match = tag.match(new RegExp(name + '="([^"]+)"', "i"));
  return match?.[1] ?? null;
};
const decode = (value) => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&apos;", "'");
const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => decode(m[1].trim()));
const checkUrl = (raw, label) => {
  try {
    const parsed = new URL(raw);
    if (parsed.origin !== origin || parsed.protocol !== "https:" || parsed.hash) {
      errors.push(label + ": outside canonical HTTPS origin: " + raw);
      return null;
    }
    return parsed.href;
  } catch {
    errors.push(label + ": invalid URL: " + raw);
    return null;
  }
};
const get = async (url) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    headers: { "User-Agent": "MOPC-Sitemap-Integrity/1.0" },
    redirect: "follow",
  });
  return { response, body: await response.text() };
};
const canonical = (html) => {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  const tag = tags.find((x) => /\brel\s*=\s*["']canonical["']/i.test(x));
  return tag?.match(/\bhref\s*=\s*["']([^"']+)/i)?.[1] || null;
};
try {
  const indexUrl = origin + "/sitemap.xml";
  const { response: indexResponse, body: index } = await get(indexUrl);
  if (indexResponse.status !== 200 || !index.includes("<sitemapindex")) throw Error("sitemap index unavailable or invalid");
  const groups = locs(index);
  if (!groups.length) throw Error("sitemap index has no groups");
  for (const raw of groups) {
    const sitemap = checkUrl(raw, "sitemap");
    if (!sitemap) continue;
    const { response, body } = await get(sitemap);
    if (response.status !== 200 || !body.includes("<urlset")) {
      errors.push("invalid group " + sitemap + ": HTTP " + response.status);
      continue;
    }
    for (const match of body.matchAll(/<url>([\\s\\S]*?)<\\/url>/g)) {
      const entry = match[1];
      const rawPage = locs(entry)[0];
      if (!rawPage) { errors.push("sitemap URL entry has no loc in " + sitemap); continue; }
      const page = checkUrl(rawPage, "page");
      if (!page) continue;
      if (seen.has(page)) errors.push("duplicate sitemap URL: " + page);
      else seen.add(page);
      const locale = new URL(page).pathname.split("/")[1];
      const alternates = [...entry.matchAll(/<xhtml:link\\b[^>]*\\/?\s*>/g)]
        .map((m) => ({ lang: xmlAttribute(m[0], "hreflang"), href: xmlAttribute(m[0], "href") }))
        .filter((a) => a.lang === "ar-EG" || a.lang === "en-EG");
      const alternateLanguages = new Set();
      for (const alternate of alternates) {
        if (alternateLanguages.has(alternate.lang))
          errors.push("duplicate hreflang " + alternate.lang + ": " + page);
        alternateLanguages.add(alternate.lang);
        const href = alternate.href && checkUrl(decode(alternate.href), "hreflang");
        if (href) alternateReferences.push({ source: page, href, lang: alternate.lang });
        if (href && new URL(href).pathname.split("/")[1] !== alternate.lang.slice(0, 2))
          errors.push("hreflang locale mismatch: " + page + " -> " + href);
      }
      if (["ar", "en"].includes(locale) && !alternateLanguages.has(locale + "-EG"))
        errors.push("missing self hreflang on " + page);
    }
  }
  // Check references only after all sitemap groups have been collected. A
  // localized URL may appear after its counterpart in the XML or another group.
  for (const item of alternateReferences) {
    if (!seen.has(item.href))
      errors.push("hreflang target absent from sitemaps: " + item.source + " -> " + item.href);
  }
  if (!seen.size) errors.push("No indexable URLs found in any sitemap group");
  // Guard the discoverability of editorial guides that should be linked and
  // present in both language sitemaps after a verified production release.
  const requiredGuides = [
    "oem-and-manufacturer-part-numbers",
    "choose-brake-pads",
  ];
  for (const slug of requiredGuides) {
    for (const locale of ["ar", "en"]) {
      const url = `${origin}/${locale}/guides/${slug}`;
      if (!seen.has(url)) errors.push("missing guide in sitemap: " + url);
    }
  }
  const allUrls = [...seen].sort();
  // Weekly rotation across the sorted full sitemap URL set. The available
  // crawl budget is bounded and partial sweeps are explicitly reported.
  // Each week advances by a batch, rather than rechecking the same sample.
  const weekIndex = Math.floor(Date.now() / (7 * 86400000));
  const rotationStart = allUrls.length ? (weekIndex * maxUrls) % allUrls.length : 0;
  const chosen = allUrls.length <= maxUrls ? allUrls : [
    ...allUrls.slice(rotationStart, rotationStart + maxUrls),
    ...allUrls.slice(0, Math.max(0, rotationStart + maxUrls - allUrls.length)),
  ];
  let next = 0;
  const worker = async () => {
    while (next < chosen.length) {
      const page = chosen[next++];
      const result = { url: page, ok: false };
      try {
        const { response, body } = await get(page);
        const declared = canonical(body);
        const tag = response.headers.get("x-robots-tag") || "";
        const metaNoindex = /<meta\b[^>]*(?:name=["']robots["'][^>]*content=["'][^"']*noindex|content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["'])/i.test(body);
        const actual = declared ? new URL(declared, page).href : null;
        result.status = response.status;
        result.canonical = actual;
        result.ok = response.status === 200 && response.url === page &&
          actual === page && !metaNoindex && !/\bnoindex\b/i.test(tag);
        if (!result.ok) errors.push("indexability mismatch " + page + " (HTTP " + response.status + ", canonical " + actual + ")");
      } catch (error) {
        result.error = String(error);
        errors.push("fetch failed " + page + ": " + result.error);
      }
      records.push(result);
    }
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  const report = {
    checkedAt: new Date().toISOString(),
    hreflangReferencesChecked: alternateReferences.length,
    origin, groups: groups.length, uniqueSitemapUrls: seen.size,
    urlsChecked: records.length, maxUrls, rotationStart, weekIndex,
    completeHttpCrawl: records.length === seen.size,
    passed: records.filter((r) => r.ok).length,
    failed: records.filter((r) => !r.ok).length,
    errors, records,
  };
  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ...report, records: undefined, errors: errors.slice(0, 20) }, null, 2));
  if (errors.length) process.exitCode = 1;
} catch (error) {
  errors.push("audit interrupted: " + String(error));
  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, JSON.stringify({ origin, errors }, null, 2));
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
