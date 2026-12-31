import { nativeEnv } from "@/lib/native/client";
import { nativeMedia, validateNativeMediaToken } from "@/lib/native/storage";
import { requireAdmin } from "@/lib/db";
export async function GET(request: Request) {
  try {
    const env = nativeEnv(),
      token = new URL(request.url).searchParams.get("t") || "",
      verified = validateNativeMediaToken(env, token);
    if (!verified) return new Response(null, { status: 404 });
    if (verified.bucket === "inquiry-images") await requireAdmin();
    const object = await nativeMedia(env, verified.bucket, verified.path);
    if (!object?.body) return new Response(null, { status: 404 });
    return new Response(object.body, {
      headers: {
        "Content-Type":
          object.httpMetadata?.contentType || "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
