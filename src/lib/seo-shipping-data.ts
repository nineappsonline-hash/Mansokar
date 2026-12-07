import "server-only";
import { unstable_cache } from "next/cache";
import { service } from "./db";
import {
  verifiedMerchantShippingDetails,
  type MerchantShippingArea,
} from "./merchant-shipping";

/** Rates are admin-editable in Supabase. Never hard-code a price in JSON-LD.
 * If the database becomes unavailable or any governorate is disabled, omit
 * unverified shipping schema rather than publishing stale values.
 */
export const currentMerchantShippingDetails = unstable_cache(async () => {
  const { data, error } = await service()
    .from("shipping_areas")
    .select("id,name,governorate,enabled,amount,service_type,delivery_min_hours,delivery_max_hours,business_days,starts_at,ends_at")
    .limit(100);
  if (error) throw error;
  return verifiedMerchantShippingDetails((data ?? []) as MerchantShippingArea[]);
}, ["mopc-merchant-shipping-schema-v1"], { revalidate: 300 });
