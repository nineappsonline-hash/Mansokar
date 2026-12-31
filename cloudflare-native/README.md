# MOPC native Cloudflare rehearsal

This branch is deliberately **read-only staging**, never the production worker. It binds an isolated D1 snapshot and two private R2 buckets. Existing historical Supabase SQL is retained for audit and comparison, but no runtime Supabase connection or credentials are required by the new application. Do not merge into the current production branch until the cutover gates pass.

## Data and storage

- D1 schema in 0001_schema.sql reflects the source's 43 public tables, constraints and indexes translated to SQLite. Identity records preserve user IDs and existing bcrypt password hashes; existing browser sessions must sign in again after cutover.
- 0002_runtime.sql installs transaction guards, order-number sequence, inventory transitions, email confirmation tokens, payment-session records and a media manifest.
- Source files are retained in the R2 catalog and private namespaces. Originally hosted product links were copied to product-images/{image ID}, and the isolated DB path was changed to {image ID}.jpg. The actual media content type is retained. Source URLs remain only in the private migration manifest for final reconciliation.
- No live order or source database changes occur on this preview. The current production worker stays online.

## Before production

1. Reconcile live source/target row counts, primary keys, all new/updated orders, manual transfers, status/payment events, sequence values and media. Use a controlled write pause or explicit final delta. Do not delete the source.
2. Set production worker config to the intended existing production worker name and bind D1/R2, enable indexing only on the canonical domain, and preserve genuine EasyKash credentials as Cloudflare secrets. Keep checkout read-only until final QA.
3. Verify existing account login and new account confirmation on a synthetic/isolated QA database; Cloudflare Email Sending should use the verified auth subdomain. Do not use customer emails for testing.
4. Verify every payment path with test orders, actual EasyKash hosted page and exact amount, verified callback and duplicate handling. The historical 755 EGP checkout reference is already used by the provider; do not reuse it blindly.
5. Verify customer data/export and receipts remain authorization-protected, cart/checkout totals and all admin operations, search/year fitments, images and mobile screens.
6. Publish via the established GitHub → Cloudflare API workflow only after user approval and keep a rollback boundary to avoid losing post-switch orders.
