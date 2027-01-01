# MOPC cart recovery

All cart snapshots, offers, redemption and unsubscribe state live in the existing Cloudflare D1 database. The dedicated Cloudflare Worker has no public HTTP endpoint and is invoked every 5 minutes by a Cron Trigger. It sends only explicit opt-in reminders at least 2 hours after activity, never through the transactional Cloudflare Email binding.

Production activation requires a verified marketing sender domain and Resend sending API key, stored as secrets on the dedicated `mopc-cart-recovery` Worker (`RESEND_API_KEY`, `CART_EMAIL_FROM`, e.g. `MOPC <offers@offers.mopc.store>`). Do not use the order-email sender. Without either secret the scheduler does not issue or send offers. Preview does not write to shared D1. The checkout email remains optional.

Coupon code is tied to the email entered at checkout, single use, 5% of merchandise before shipping, 24-hour expiry. Checkout uses the native atomic redemption guards. A claimed send is not retried blindly if the provider outcome is uncertain; the admin page displays the failure. Explicit unsubscribe suppresses future cart messages. Avoid activating with an unverified sender or importing historical contacts as opted-in.

Local verification: `node --import tsx tests/native-commerce.test.ts`.
