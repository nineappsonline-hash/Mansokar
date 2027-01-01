import { bindings, defineConfig, defineWorker } from "cf/config";
export default defineConfig({
  worker: defineWorker({
    name: "mopc-native-app-preview",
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
        "https://mopc-native-app-preview.zaitandfilter.workers.dev",
      ),
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: ["noreply@auth.mopc.store"],
      }),
      AUTH_EMAIL_FROM: bindings.text("noreply@auth.mopc.store"),
      AUTH_SITE_URL: bindings.text(
        "https://mopc-native-app-preview.zaitandfilter.workers.dev",
      ),
      MOPC_CLOUDFLARE_NATIVE: bindings.text("true"),
      MOPC_NATIVE_PREVIEW: bindings.text("true"),
      MOPC_ACTIVITY_ENABLED: bindings.text("true"),
      STORE_LAUNCH_APPROVED: bindings.text("false"),
      SEO_DOMAIN_MIGRATION: bindings.text("false"),
      ALLOW_DEMO_CHECKOUT: bindings.text("false"),
      COD_ENABLED: bindings.text("true"),
      PAYMENT_MODE: bindings.text("online"),
      // Export only published, real, orderable products with recorded images,
      // verified stock, condition and positive price. The feed has no private data.
      MERCHANT_FEED_ENABLED: bindings.text("true"),
      MERCHANT_FEED_PUBLIC: bindings.text("true"),
      MERCHANT_EG_ELIGIBILITY_CONFIRMED: bindings.text("true"),
      MERCHANT_SHIPPING_CONFIGURED: bindings.text("true"),
    },
  }),
});
