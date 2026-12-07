#!/usr/bin/env node
/** Public, unauthenticated security smoke test for private SEO reports. */
const origin = new URL(process.env.SEO_BASE_URL || "https://mopc.store").origin;
const checks = [
  "/api/admin/duplicate-product-review",
  "/api/admin/duplicate-product-review?format=csv",
  "/api/admin-seo-report?make=all",
];
let failures = 0;
for (const path of checks) {
  try {
    const response = await fetch(origin + path, {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      headers: { "User-Agent": "MOPC-Security-Smoke/1.0" },
    });
    const body = await response.text();
    const privateHeader = response.headers.get("cache-control") || "";
    const allowsPublicAccess = response.status === 200 || /^text\/csv/i.test(response.headers.get("content-type") || "");
    const blocked = [401, 403].includes(response.status) &&
      /private|no-store/i.test(privateHeader) && !allowsPublicAccess;
    console.log(JSON.stringify({
      path, status: response.status,
      cacheControl: privateHeader,
      result: blocked ? "PASS" : "FAIL",
    }));
    if (!blocked) failures += 1;
    if (body.length > 200000) failures += 1;
  } catch (error) {
    console.error(JSON.stringify({ path, result:"INCONCLUSIVE", reason:String(error) }));
    failures += 1;
  }
}
if (failures) process.exitCode = 1;
