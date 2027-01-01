import {
  migrationRedirect,
  rootLocaleRedirect,
  legacyVehicleModelRedirect,
  siteOrigin,
  indexingApproved,
} from "@/lib/site-url";
import { duplicateProductRedirectPath } from "@/lib/duplicate-product-aliases";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  // The data-copy environment is read-only and must never be indexed.
  if (
    process.env.MOPC_NATIVE_PREVIEW === "true" &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())
  ) {
    return NextResponse.json(
      { error: "Staging preview is read-only" },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      },
    );
  }
  if (
    process.env.MOPC_NATIVE_PREVIEW === "true" &&
    (/^\/(admin|auth)(\/|$)/.test(request.nextUrl.pathname) ||
      /^\/(ar|en)\/(account|garage|track-order|order)(\/|$)/.test(
        request.nextUrl.pathname,
      ) ||
      (/^\/api\//.test(request.nextUrl.pathname) &&
        ![
          "/api/health",
          "/api/products",
          "/api/merchant-feed",
          "/api/suggest",
          "/api/native-media",
        ].includes(request.nextUrl.pathname)))
  ) {
    return new NextResponse("Not available on preview", {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  const canonicalRoot = rootLocaleRedirect(request.nextUrl);
  if (canonicalRoot) return NextResponse.redirect(canonicalRoot, 308);
  const migratedModel = legacyVehicleModelRedirect(request.nextUrl);
  if (migratedModel) return NextResponse.redirect(migratedModel, 308);
  const redirect = migrationRedirect(request.nextUrl);
  if (redirect) return NextResponse.redirect(redirect, 308);
  // Preserve legacy product links while consolidating SEO onto one stable
  // published page. Underlying rows remain untouched for carts and orders.
  const duplicatePath = duplicateProductRedirectPath(request.nextUrl.pathname);
  if (duplicatePath) {
    const canonical = request.nextUrl.clone();
    canonical.pathname = duplicatePath;
    return NextResponse.redirect(canonical, 308);
  }
  const headers = new Headers(request.headers);
  headers.set("x-mopc-pathname", request.nextUrl.pathname);
  headers.set(
    "x-mansokar-locale",
    request.nextUrl.pathname.startsWith("/en") ||
      request.nextUrl.pathname.startsWith("/admin")
      ? "en"
      : "ar",
  );
  let response = NextResponse.next({ request: { headers } });
  const protectPreview = () => {
    if (
      /^\/(admin|api|auth)(\/|$)/.test(request.nextUrl.pathname) ||
      /^\/(ar|en)\/(cart|checkout|account|garage|favorites|compare|track-order|order)(\/|$)/.test(
        request.nextUrl.pathname,
      ) ||
      !indexingApproved() ||
      request.nextUrl.hostname !== new URL(siteOrigin()).hostname
    )
      response.headers.set("X-Robots-Tag", "noindex, follow");
  };
  protectPreview();
  const authPath =
    /^\/(admin|api|auth|(?:ar|en)\/(?:account|garage|order|track-order))(?:\/|$)/.test(
      request.nextUrl.pathname,
    );
  if (process.env.MOPC_NATIVE_PREVIEW === "true")
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (authPath) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
