# MOPC — Google Search Console SEO baseline (7 December 2026)

Source: connected OpenSEO / Google Search Console, project `ff3735e4-4abc-4700-8b7c-6e191036d634`.
This is a historical **pre-optimization** baseline, not a measurement of the December 7 changes.

## Web search metrics

| Metric | 2026-11-07 to 2026-12-04 |
| --- | ---: |
| Clicks | 6 |
| Impressions | 176 |
| CTR | 3.41% |
| Days with available rows | 24 |

Comparison period 2026-10-10 to 2026-11-06 returned **zero rows**. Do not present this as proof of a measurable percentage increase: indexing and reporting may not yet have started.

## Opportunity pages (small samples; do not extrapolate)

| Page | Impressions | Clicks | Average position |
| --- | ---: | ---: | ---: |
| /ar/brands/opel/grandland-x/spare-parts | 10 | 1 | 6.1 |
| /ar/brands/opel/crossland-x/spare-parts | 8 | 0 | 3.9 |
| /ar/brands/chevrolet/captiva | 7 | 0 | 5.9 |
| /ar/brands/opel/astra-j/mechanical-parts | 6 | 0 | 4.8 |
| /en/brands/chevrolet/cruze | 6 | 0 | 3.3 |
| /en/brands/mg/zs | 1 | 0 | 78 |

Several GSC impressions reference **retired product URLs** which are now HTTP 308 redirected to surviving canonical products; don't rank old and new as two separate products.

## GSC URL inspection snapshots (historical crawls)

The six model pages above were reported **Submitted and indexed** (Google's last crawls on 2026-11-26), with matching user/Google canonicals. /en/products/engine-mount-gm-p-051ea3e7-bd79-4468-909e-fba534d128ef and /ar/products/genuine-parts-p-44e8e971-c0d3-4578-a1aa-9dd7ef07d4fa were also indexed. Product-rich-results errors in the historical **November** inspections should not be confused with current live markup. Production's Product/Offer EGP checks have passed on current URLs.

The Peugeot guide /ar/guides/peugeot-2008-3008-parts-check was marked **URL unknown to Google** during this inspection, despite being live and indexable. Peugeot currently has no verified product-model inventory; do not invent fitment or create thin commercial pages.

## Follow-up protocol

1. Compare matching 28-day **complete** GSC periods, ideally after 2027-01-07 so a full post-change period is available.
2. Report clicks, impressions, CTR and average position by **canonical product URL**, model page, query and locale; highlight zero-click pages with real impressions.
3. Reinspect historical rich-results warnings *after Google recrawls*; use the read-only production audit for current markup and redirects.
4. Read the daily GitHub production SEO crawl report, including `productUrlsInSitemap`, `sweepSize`, `rotatingSlots`, `sweepOffset`, passed/failed Product/Offer and canonical checks. Fix confirmed live failures before resubmitting URLs.
5. Do not treat IndexNow submissions as Google indexing, or claim traffic improvements before complete new Google performance data.

No product images, fitments, prices or stock were modified as part of this baseline.
