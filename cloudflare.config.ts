import { bindings, defineConfig, defineWorker } from "cf/config";
export default defineConfig({
  worker: defineWorker({
    name: "mopc-production",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-02",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        id: "c0577a9c-a6e6-486a-a064-020540652938",
        name: "mopc-native-staging",
      }),
      CATALOG: bindings.r2({ name: "mopc-native-catalog" }),
      PRIVATE: bindings.r2({ name: "mopc-native-private" }),
      NEXT_PUBLIC_SITE_URL: bindings.text(
        "https://mopc.store",
      ),
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: ["noreply@auth.mopc.store"],
      }),
      AUTH_EMAIL_FROM: bindings.text("noreply@auth.mopc.store"),
      ORDER_EMAIL_ENABLED: bindings.text("true"),
      ORDER_EMAIL_ADMIN: bindings.text("mo.dowaik@gmail.com"),
      AUTH_SITE_URL: bindings.text(
        "https://mopc.store",
      ),
      MOPC_CLOUDFLARE_NATIVE: bindings.text("true"),
      MOPC_NATIVE_PREVIEW: bindings.text("false"),
      MOPC_ACTIVITY_ENABLED: bindings.text("true"),
      STORE_LAUNCH_APPROVED: bindings.text("true"),
      SEO_DOMAIN_MIGRATION: bindings.text("true"),
      ALLOW_DEMO_CHECKOUT: bindings.text("false"),
      COD_ENABLED: bindings.text("true"),
      PAYMENT_MODE: bindings.text("online"),
      // Export only public, eligible catalog products; admin and customer data remain private.
      MERCHANT_FEED_ENABLED: bindings.text("true"),
      MERCHANT_FEED_PUBLIC: bindings.text("true"),
      MERCHANT_EG_ELIGIBILITY_CONFIRMED: bindings.text("true"),
      MERCHANT_SHIPPING_CONFIGURED: bindings.text("true"),
    },
  }),
});
