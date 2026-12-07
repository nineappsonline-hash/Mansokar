"use client";

/** Convert picked photos into metadata-free, max-1600px JPEGs before upload.
 * The Cloudflare Worker can validate JPEGs without loading native image codecs. */
export async function prepareCatalogImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("اختار صورة JPG أو PNG أو WebP.");
  if (file.size > 5_000_000)
    throw Error("حجم الصورة لازم يكون أقل من 5 ميجابايت.");
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    if (bitmap.width * bitmap.height > 25_000_000)
      throw Error("أبعاد الصورة كبيرة جدًا.");
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("المتصفح مش قادر يجهز الصورة. جرّب صورة تانية.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(Error("تعذر تحويل الصورة إلى JPG.")),
        "image/jpeg",
        0.85,
      );
    });
    if (blob.size > 5_000_000)
      throw Error("الصورة بعد المعالجة أكبر من 5 ميجابايت.");
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}

/** API errors can be HTML (e.g. edge runtime failure); never expose JSON.parse errors. */
export async function catalogUploadResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (response.status === 401 || response.status === 403)
      throw Error("انتهت جلسة الإدارة أو مفيش صلاحية للرفع. سجل دخولك تاني.");
    if (response.status === 413)
      throw Error("حجم الصورة أكبر من الحد المسموح.");
    throw Error("خدمة رفع الصور رجعت استجابة غير متوقعة (HTTP " + response.status + "). جرّب تاني.");
  }
  const result = await response.json() as { path?: string; url?: string; error?: string };
  if (!response.ok || !result.path) throw Error(result.error || "تعذر رفع الصورة. جرّب تاني.");
  return { path: result.path, url: result.url || "" };
}
