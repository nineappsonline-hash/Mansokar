import { createHmac, timingSafeEqual } from "node:crypto";
export interface NativeR2Object {
  size: number;
  httpMetadata?: { contentType?: string };
  body?: ReadableStream;
  arrayBuffer?: () => Promise<ArrayBuffer>;
}
export interface NativeR2Bucket {
  get(key: string): Promise<NativeR2Object | null>;
  head(key: string): Promise<NativeR2Object | null>;
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | Blob,
    options?: {
      httpMetadata?: { contentType: string };
      onlyIf?: { etagDoesNotMatch: string };
    },
  ): Promise<NativeR2Object | null>;
  delete(key: string | string[]): Promise<void>;
}
export type StorageEnvironment = {
  CATALOG: NativeR2Bucket;
  PRIVATE: NativeR2Bucket;
  MEDIA_SIGNING_SECRET: string;
};
type Bucket = "catalog-images" | "inquiry-images";
const VALID = /^[a-f0-9-]+\.jpg$/i;
const ensureBucket = (bucket: string): Bucket => {
  if (bucket !== "catalog-images" && bucket !== "inquiry-images")
    throw Error("Unknown storage bucket");
  return bucket;
};
const ensurePath = (path: string) => {
  if (!VALID.test(path) || path.length > 120)
    throw Error("Invalid storage path");
  return path;
};
const physical = (env: StorageEnvironment, bucket: Bucket) =>
  bucket === "catalog-images" ? env.CATALOG : env.PRIVATE;
const normalKey = (bucket: Bucket, path: string) =>
  bucket + "/" + ensurePath(path);
async function keyFor(env: StorageEnvironment, bucket: Bucket, path: string) {
  const raw = normalKey(bucket, path);
  const object = await physical(env, bucket).head(raw);
  if (object) return raw;
  // Remote catalog assets were copied under product image UUID; the target DB uses
  // the corresponding local .jpg identifier. The object retains its original MIME.
  if (bucket === "catalog-images") {
    const alt = "product-images/" + path.slice(0, -4);
    if (await env.CATALOG.head(alt)) return alt;
  }
  return null;
}
function token(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
function encode(
  env: StorageEnvironment,
  bucket: Bucket,
  path: string,
  seconds: number,
) {
  if (!env.MEDIA_SIGNING_SECRET || env.MEDIA_SIGNING_SECRET.length < 32)
    throw Error("Media signing unavailable");
  const payload = Buffer.from(
    JSON.stringify({
      bucket,
      path,
      exp: Math.floor(Date.now() / 1000) + Math.min(600, Math.max(1, seconds)),
    }),
  ).toString("base64url");
  return payload + "." + token(env.MEDIA_SIGNING_SECRET, payload);
}
export function validateNativeMediaToken(
  env: StorageEnvironment,
  raw: string,
): { bucket: Bucket; path: string } | null {
  try {
    if (!env.MEDIA_SIGNING_SECRET || raw.length > 1000) return null;
    const [payload, sig, ...other] = raw.split(".");
    if (other.length || !payload || !sig) return null;
    const expected = Buffer.from(token(env.MEDIA_SIGNING_SECRET, payload)),
      got = Buffer.from(sig);
    if (expected.length !== got.length || !timingSafeEqual(expected, got))
      return null;
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (
      !Number.isInteger(parsed.exp) ||
      parsed.exp < Math.floor(Date.now() / 1000) ||
      parsed.exp > Math.floor(Date.now() / 1000) + 600
    )
      return null;
    return {
      bucket: ensureBucket(parsed.bucket),
      path: ensurePath(parsed.path),
    };
  } catch {
    return null;
  }
}
export async function nativeMedia(
  env: StorageEnvironment,
  bucket: Bucket,
  path: string,
) {
  const b = physical(env, bucket),
    key = await keyFor(env, bucket, path);
  return key ? b.get(key) : null;
}
export function nativeStorage(env: StorageEnvironment) {
  return {
    from(name: string) {
      const bucket = ensureBucket(name),
        b = physical(env, bucket);
      const sign = async (path: string, seconds: number) => {
        try {
          if (!(await keyFor(env, bucket, path))) throw Error("File not found");
          return {
            data: {
              signedUrl:
                "/api/native-media?t=" +
                encodeURIComponent(encode(env, bucket, path, seconds)),
            },
            error: null,
          };
        } catch (e) {
          return { data: null, error: e as Error };
        }
      };
      return {
        createSignedUrl: sign,
        createSignedUrls: async (paths: string[], seconds: number) => ({
          data: await Promise.all(
            paths.map(async (path) => {
              const r = await sign(path, seconds);
              return {
                path,
                signedUrl: r.data?.signedUrl ?? null,
                error: r.error?.message ?? null,
              };
            }),
          ),
          error: null,
        }),
        download: async (path: string) => {
          try {
            const object = await nativeMedia(env, bucket, path);
            if (!object?.arrayBuffer) throw Error("Not found");
            return {
              data: new Blob([await object.arrayBuffer()], {
                type:
                  object.httpMetadata?.contentType ||
                  "application/octet-stream",
              }),
              error: null,
            };
          } catch (e) {
            return { data: null, error: e as Error };
          }
        },
        upload: async (
          path: string,
          body: ArrayBuffer | ArrayBufferView | Blob,
          opt: { contentType?: string; upsert?: boolean } = {},
        ) => {
          try {
            const key = normalKey(bucket, path);
            const object = await b.put(key, body, {
              httpMetadata: {
                contentType: opt.contentType || "application/octet-stream",
              },
              ...(opt.upsert ? {} : { onlyIf: { etagDoesNotMatch: "*" } }),
            });
            if (!object) throw Error("File already exists");
            return { data: { path }, error: null };
          } catch (e) {
            return { data: null, error: e as Error };
          }
        },
        remove: async (paths: string[]) => {
          try {
            const keys = (
              await Promise.all(paths.map((path) => keyFor(env, bucket, path)))
            ).filter((k): k is string => !!k);
            if (keys.length) await b.delete(keys);
            return { data: paths.map((name) => ({ name })), error: null };
          } catch (e) {
            return { data: null, error: e as Error };
          }
        },
      };
    },
  };
}

/** In native mode, import supported external catalog photos into R2 before
 * publishing their product rows. Never serve the third-party URLs to buyers. */
export async function ingestCatalogImage(
  env: StorageEnvironment,
  source: string,
): Promise<string> {
  const allowed = new Set(["ik.imagekit.io", "i.postimg.cc"]);
  let url = new URL(source),
    response: Response | null = null;
  for (let i = 0; i < 3; i++) {
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !allowed.has(url.hostname)
    )
      throw Error(
        "Upload the photo to MOPC first (unsupported remote image host).",
      );
    response = await fetch(url.href, {
      redirect: "manual",
      headers: { Accept: "image/*" },
    });
    if (response.status < 300 || response.status >= 400) break;
    const next = response.headers.get("Location");
    if (!next) throw Error("Image redirect invalid");
    url = new URL(next, url);
  }
  if (!response?.ok) throw Error("Unable to import remote product photo");
  const type = (response.headers.get("Content-Type") || "").split(";")[0];
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(type) ||
    Number(response.headers.get("Content-Length") || 0) > 5_000_000
  )
    throw Error("Unsupported or oversized product photo");
  const buf = await response.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 5_000_000)
    throw Error("Unsupported or oversized product photo");
  const path = crypto.randomUUID() + ".jpg";
  const result = await nativeStorage(env)
    .from("catalog-images")
    .upload(path, buf, { contentType: type, upsert: false });
  if (result.error) throw result.error;
  return path;
}
