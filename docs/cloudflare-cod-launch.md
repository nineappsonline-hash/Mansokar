# MOPC Cloudflare COD-only launch

Branch: `cloudflare/production-cod` (separate from read-only `cloudflare/staging`).

- Target Worker: `mopc-production` / https://mopc-production.zaitandfilter.workers.dev
- `PAYMENT_MODE=cod_only` and `COD_ENABLED=true`: only Cash on Delivery is offered and allowed by the checkout API. EasyKash webhook/callback POST return 503 while this mode is enabled. Existing InstaPay/wallet workflows are hidden in COD-only mode, without deleting them from code.
- Existing Supabase project: `egcrsphvijzibaamwoes`. No database copy or destructive migration.
- Supabase public URL and publishable key are safe-to-expose bindings; **server-only `SUPABASE_SECRET_KEY` must be attached separately to production Worker**. Do not copy it into Git or chat. The staging secret does not automatically appear on the new Worker.
- Production checkout is **not certified** until `GET /api/health?ready=1` returns `ready` from the production Worker, quote/checkout validation is tested, admin login/orders are verified, and a controlled Cash on Delivery order is completed and confirmed in admin. Keep storefront noindexed until the final DNS cutover.
- Before GoDaddy nameserver changes, Cloudflare zone `mopc.store` must contain the current DNS records including MX, SPF, DKIM, DMARC, CNAME, TXT and A/AAAA as applicable. The existing zone was empty and pending when inspected.
- DNS migration: point root and www to the production Worker only after readiness; check SSL, redirects, OG tags, sitemap/robots, product URLs and merchant feeds. Preserve original DNS snapshot and rollback path.
