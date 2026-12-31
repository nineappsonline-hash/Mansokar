import "server-only";
import { env } from "cloudflare:workers";
import { nativeQuery, type D1Database, type Row } from "./d1";
import { nativeAuth, type AuthEnvironment } from "./auth";
import {
  nativeStorage,
  ingestCatalogImage,
  type StorageEnvironment,
} from "./storage";
import {
  checkoutQuote,
  placeOrder,
  searchProducts,
  modelCategoryTotals,
  consumeRateLimit,
} from "./commerce";
import {
  garageChange,
  createInquiry,
  adminCustomers,
  adminMessage,
  adminInventory,
  recordPayment,
  verifyTransfer,
  reconcilePayment,
  adminHero,
  adminCommit,
} from "./operations";
type NativeEnv = AuthEnvironment & StorageEnvironment;
export function nativeEnv(): NativeEnv {
  return env as unknown as NativeEnv;
}
export function nativeConfigured() {
  const e = nativeEnv();
  return !!e.DB && !!e.CATALOG && !!e.PRIVATE;
}
export function nativeClient() {
  const e = nativeEnv();
  if (!nativeConfigured()) throw Error("Cloudflare storage is not configured");
  const db = e.DB;
  const handlers: Record<string, (db: D1Database, args: Row) => Promise<any>> =
    {
      search_products: searchProducts,
      search_products_by_car: searchProducts,
      model_category_inventory_counts: modelCategoryTotals,
      checkout_quote: checkoutQuote,
      place_order: placeOrder,
      consume_rate_limit: consumeRateLimit,
      garage_change: garageChange,
      create_inquiry_v2: createInquiry,
      admin_customer_accounts: adminCustomers,
      admin_update_message_atomic: adminMessage,
      admin_set_counted_inventory: adminInventory,
      record_payment_event: recordPayment,
      verify_manual_transfer: verifyTransfer,
      admin_reconcile_payment: reconcilePayment,
      admin_save_hero_slides: adminHero,
      admin_commit: adminCommit,
    };
  return {
    from: (table: string) => nativeQuery(db, table),
    storage: nativeStorage(e),
    auth: nativeAuth(e),
    rpc: async (name: string, args: Row) => {
      try {
        const handler = handlers[name];
        if (!handler) throw Error("Native operation not available");
        let uploaded: string[] = [];
        if (
          name === "admin_commit" &&
          ["admin-images", "admin-import"].includes(args.p_action)
        ) {
          const authorized = await db
            .prepare("SELECT user_id FROM admins WHERE user_id=? AND enabled=1")
            .bind(String(args.p_actor))
            .first();
          if (!authorized) throw Error("Forbidden");
          const groups =
            args.p_action === "admin-import"
              ? (args.p_payload as Row[])
                  .filter((r) => Array.isArray(r.images))
                  .map((r) => r.images)
              : [args.p_payload.images];
          const images = groups
            .flat()
            .filter((x) => String(x.path || "").startsWith("https://"));
          if (images.length > 50)
            throw Error("Upload remote photos in batches of 50 or fewer");
          try {
            for (const photo of images) {
              photo.path = await ingestCatalogImage(e, photo.path);
              uploaded.push(photo.path);
            }
            return { data: (await handler(db, args)) ?? null, error: null };
          } catch (error) {
            if (uploaded.length)
              await nativeStorage(e).from("catalog-images").remove(uploaded);
            throw error;
          }
        }
        return { data: (await handler(db, args)) ?? null, error: null };
      } catch (e) {
        return {
          data: null,
          error: e instanceof Error ? e : Error("Native operation failed"),
        };
      }
    },
  };
}
