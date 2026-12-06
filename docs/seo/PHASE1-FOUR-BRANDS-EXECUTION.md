# MOPC SEO / AIO — Phase 1 implementation (2026-12-07)

## Scope and non-negotiable publication rules

Priority: Chevrolet, Opel, Renault, MG in Egypt; Arabic-first, English where translated. The existing make/model/category URLs, schema and public XML sitemaps are inventory-backed. **Never publish empty permutations** (model × year × engine × city) or claim universal fitment. Vehicle records and actual product applications, not editorial copy, determine which pages are published/indexable.

## Implemented in this change

1. Added bilingual model-specific editorial fitment/selection notes for Renault (Logan, New Logan, Sandero, Stepway, Duster, Megane and its II/III/IV generations, Fluence, Clio, Captur, Kadjar). These enrich registered live model pages only: they do **not** create brands, models or years in the database.
2. Added notes for the high-intent Chevrolet, Opel and MG models omitted from the earlier editorial target map. This makes existing model pages more useful without asserting undocumented compatibility.
3. Added regression checks ensuring editorial coverage never manufactures a model or duplicates a model/category URL for an entire catalogue.
4. Expanded the existing scheduled production SEO smoke audit to report Arabic and English inventory-backed make, model and make/model/category URL counts for all four priority brands. A zero count is reported as an inventory/data gap, not masked with phantom pages.

## Verification gates

- Run the repository's TypeScript, unit test and Next.js build suites (CI).
- Run Vinext production build and deploy only via the already-established `cloudflare/production-cod` GitHub Actions → Cloudflare API worker pipeline.
- Verify production health and existing bindings; workflow rolls back if verification fails.
- Run the scheduled SEO live audit to collect current sitemap counts and sampled product/vehicle route health. Its diagnostic artifact is `mopc-seo-live-report`.

## Evidence limitations

The connected Supabase account did not list the MOPC production database. Consequently, current product counts, live Renault records, Search Console clicks/impressions, index status and exact competitor rankings are **not** verified. Older SEO baseline files (November 2026) are historical, not current inventory metrics. A live website fetch from the current research runtime failed; CI can still verify production at deployment time.

## Next backlog, in order

1. Obtain live production sitemap coverage and actual car model + product mapping (read-only database/admin export) before generating additional landing routes.
2. Reconcile Renault real brand/model slugs, model-only applications and translations; add missing inventory in the admin panel only after checking supplier records.
3. Select the highest-value make/model/categories with real eligible product counts and useful differentiation. Prioritize categories and product MPN/part synonyms, not thin year-location doorway pages.
4. Connect/verify Google Search Console and acquire Egypt mobile keyword baseline. Prioritize keywords by transactions and rankings, not assumed search volume.
5. Product page QA: factual MPN, photos, actual availability, fitment granularity; reconcile Merchant Center eligibility and site-visible pricing.
6. Publish first technically reviewed vehicle/part selection guides and set up a measured AI citations panel; separate observed citations from assumptions.

## Competitive pattern to implement selectively

- AutoSpare: multi-level make/model/category information architecture.
- XMEGA: deep MG model-specific category hubs.
- Shasih: concrete part-type pages by Chevrolet model/generation.
- Renault specialists: a reliable, complete Renault catalog namespace with original generation identifiers.

Adopt discoverability patterns, not competitor wording, images or unverified fitment promises.
