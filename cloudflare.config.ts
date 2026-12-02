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
      NEXT_PUBLIC_SUPABASE_URL: bindings.text("https://egcrsphvijzibaamwoes.supabase.co"),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: bindings.text("sb_publishable_eiiPyEGOU-a5dhwvXES33g_1vAg1Xx0"),
      NEXT_PUBLIC_SITE_URL: bindings.text("https://mopc-production.zaitandfilter.workers.dev"),
      STORE_LAUNCH_APPROVED: bindings.text("false"),
      SEO_DOMAIN_MIGRATION: bindings.text("false"),
      ALLOW_DEMO_CHECKOUT: bindings.text("false"),
      COD_ENABLED: bindings.text("true"),
      PAYMENT_MODE: bindings.text("cod_only"),
      MERCHANT_FEED_ENABLED: bindings.text("false"),
    },
  }),
});
