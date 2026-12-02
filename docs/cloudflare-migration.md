# MOPC Cloudflare cutover checklist (staging)

## Verified state — 2026-12-02

- GitHub branch: `cloudflare/staging`; draft PR #59 (not merged).
- Worker: `mopc-staging`; preview: https://mopc-staging.zaitandfilter.workers.dev
- Cloudflare automatic builds linked to this branch; deployment confirmed successful.
- Browser checks passed for `/`, `/ar`, `/admin`, `/api/health`, `/_next/image`; `POST` rejected with 403 on preview.
- `/api/health?ready=1` reports `not-ready`: server database key not configured.
- Supabase project: `egcrsphvijzibaamwoes` (Mansokar), existing production data; DO NOT reset/migrate or run writes in staging.
- Domain `mopc.store` is pending in Cloudflare; currently delegated to GoDaddy. Do not change nameservers until DNS records and payment flows are verified.

## Environment variables

### Available from connected Supabase

- `NEXT_PUBLIC_SUPABASE_URL`: https://egcrsphvijzibaamwoes.supabase.co
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: available via Supabase Dashboard > Project Settings > API Keys. The public key can be retrieved with the Supabase connector; DO NOT paste a privileged service key into the repository.
- `NEXT_PUBLIC_SITE_URL`: staging URL for isolated preview, `https://mopc.store` for the production Worker.

### Missing privileged values — must be set in Cloudflare Worker Variables and Secrets

- `SUPABASE_SECRET_KEY` — Supabase project > Settings > API Keys > Secret API keys; create or reveal a server-side `sb_secret_...` key (or legacy `service_role` until migrated). **Never expose via `NEXT_PUBLIC_*` or commit**.
- `EASYKASH_API_KEY` — EasyKash merchant portal > Settings / Integration Settings / Cash API. Required for real payment initiation.
- `EASYKASH_HMAC_SECRET` — same EasyKash page; required to verify webhook signatures. Configure before enabling callbacks.
- `CRON_SECRET` — generate a fresh long random server-only value if enabling protected scheduled cleanup.
- `MERCHANT_FEED_TOKEN` — optional; generate dedicated long random secret if enabling protected Google Merchant feed.
- `ADMIN_BOOTSTRAP_EMAIL` — optional; set verified admin email only when needed. This is not a secret key but admin-sensitive.
- `EASYKASH_FALLBACK_EMAIL` — optional; choose a real monitored order email address.

### Operational flags (not secrets)

- Preview: `STORE_LAUNCH_APPROVED=false`, `SEO_DOMAIN_MIGRATION=false`, `ALLOW_DEMO_CHECKOUT=false`, `COD_ENABLED=false`, `MERCHANT_FEED_ENABLED=false`, `ANALYTICS_ENABLED=false`.
- Production: restore intended values from current Vercel configuration, including `COD_ENABLED`, `ADMIN_ATOMIC_MESSAGE_ENABLED`, merchant flags and SEO gates only after testing. Do not guess their values.
- `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `NEXT_PUBLIC_GA4_ID`, `MERCHANT_FEED_USERNAME`, `SEO_CONTENT_TIMESTAMPS_ENABLED`, `SEO_ALLOW_TRAINING_CRAWLERS` are optional or feature-dependent.
- Public vars used by browser need to be available at **build time** (Cloudflare Workers Builds trigger settings), and runtime values/secrets need to be available to the Worker itself.

## Security/acceptance criteria before going live

1. Never paste secrets into GitHub, public issues, PR comments, or chat. Use Cloudflare dashboard > Workers & Pages > mopc-staging > Settings > Variables and Secrets for encrypted values; inspect production build variables separately if needed.
2. Validate `GET /api/health?ready=1` returns 200 / `ready` after backend configuration; no direct prod DB writes from public staging.
3. Verify products count, images, car compatibility, login/admin, add-to-cart, checkout, order saved, payment status update, EasyKash signature verification, webhook retries and idempotency in a controlled test.
4. Keep preview write blocking enabled; prepare a **distinct production Worker** rather than removing staging protection.
5. Before switching GoDaddy nameservers, inventory and copy all old DNS records, especially email `MX`, SPF, DKIM, DMARC, verification TXT, and any subdomains. Cloudflare zone was created with an empty DNS record list.
6. Check `mopc.store` TLS, redirects, sitemap and robots, merchant feed URL, EasyKash callback and Google Search Console on new production Worker. Only then update GoDaddy delegation and test DNS propagation.

## DNS nameservers (NOT applied)

- `ariella.ns.cloudflare.com`
- `luke.ns.cloudflare.com`

Status is **not production ready** until the secret and end-to-end checks pass.

## Verification update — 2026-12-02

- Added public Supabase URL / publishable key as Cloudflare Worker text bindings and Workers Builds environment variables, without committing privileged credentials.
- User-created `SUPABASE_SECRET_KEY` confirmed attached to `mopc-staging`; **GET /api/health?ready=1 now returns `ready`**.
- Cloudflare build on commit `5c4ad78c` deployed successfully.
- Read-only live-data smoke checks passed: published product API returned a real product from Supabase, and `/ar/catalog`, a product detail page, `/ar/cart`, `/ar/account`, `/admin` all rendered without visible server error.
- POST requests to both `/api/easykash-webhook` and `/api/health` returned **403** on staging after the database connection was enabled. No production orders or payments were created.
- **Still missing from `mopc-staging` Worker secret bindings:** `EASYKASH_API_KEY`, `EASYKASH_HMAC_SECRET`. Do not test live checkout until added to a separate controlled production environment.
- Cloudflare DNS zone remains **pending and has 0 DNS records**; don't change nameservers yet. GoDaddy DNS record export/inventory required first.
