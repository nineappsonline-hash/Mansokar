"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Upload } from "lucide-react";
import styles from "./vehicle-photo-upload.module.css";

type Photo = { url: string; alt: { ar: string; en: string } };
export function VehiclePhotoUpload({
  slot,
  title,
  name,
  initial,
  fallback,
}: {
  slot: string;
  title: string;
  name: { ar: string; en: string };
  initial?: Photo;
  fallback?: string;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(initial?.url || fallback);
  const [assigned, setAssigned] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const alt = { ar: `صورة ${name.ar}`, en: `${name.en} vehicle photo` };
  async function assign(path: string | null) {
    const response = await fetch("/api/admin-site-media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, path, alt }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "تعذر حفظ الصورة");
  }
  async function upload(files: File[]) {
    if (busy || !files.length) return;
    if (files.length !== 1) {
      setMessage("اختار صورة واحدة.");
      return;
    }
    const file = files[0];
    setBusy(true);
    setMessage("جاري الرفع والحفظ…");
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
        throw Error("اختار JPG أو PNG أو WebP.");
      if (file.size > 5_000_000) throw Error("الحد الأقصى 5 ميجابايت.");
      const data = new FormData();
      data.append("image", file);
      const response = await fetch("/api/upload?kind=site", {
        method: "POST",
        body: data,
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "تعذر رفع الصورة");
      await assign(result.path);
      setUrl(result.url);
      setAssigned(true);
      setMessage("تم الحفظ على المتجر.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel} aria-label={title}>
      <div>
        <h3>{title}</h3>
        <p>{name.en}</p>
      </div>
      <div className={styles.content}>
        <div className={styles.preview}>
          {url ? (
            <img src={url} alt={alt.en} />
          ) : (
            <div>
              <ImagePlus size={30} />
              <span>لا توجد صورة</span>
            </div>
          )}
        </div>
        <div className="stack">
          <div
            className={`${styles.drop} ${dragging ? styles.active : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void upload(Array.from(e.dataTransfer.files));
            }}
            aria-busy={busy}
          >
            <Upload size={22} aria-hidden="true" />
            <strong>{busy ? "جاري الحفظ…" : "اسحب الصورة هنا"}</strong>
            <label className={styles.browse}>
              {busy ? "انتظر…" : "اختيار صورة"}
              <input
                aria-label={`Upload ${name.en} photo`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  const files = Array.from(e.currentTarget.files || []);
                  e.currentTarget.value = "";
                  void upload(files);
                }}
              />
            </label>
            <small>JPG / PNG / WebP · حتى 5 ميجابايت · حفظ تلقائي</small>
          </div>
          {assigned && (
            <button
              type="button"
              className={styles.remove}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMessage("جاري استرجاع الصورة…");
                try {
                  await assign(null);
                  setUrl(fallback);
                  setAssigned(false);
                  setMessage("تم استرجاع الصورة الافتراضية.");
                  router.refresh();
                } catch (error) {
                  setMessage(
                    error instanceof Error
                      ? error.message
                      : "تعذر إزالة الصورة",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              استرجاع الصورة الافتراضية
            </button>
          )}
        </div>
      </div>
      <p role="status" className={styles.message}>
        {message}
      </p>
    </section>
  );
}
