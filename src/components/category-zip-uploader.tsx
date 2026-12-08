"use client";
import { useRef, useState } from "react";
import { prepareCatalogImage, catalogUploadResponse } from "@/lib/catalog-photo-client";

type Category = { slug: string; name: { ar: string; en: string } };
const fileNames: Record<string, string[]> = {
  "oils-fluids": ["سوائل و زيوت.webp"],
  "ignition": ["بوجيهات.webp"],
  "sensors": ["حساسات.webp"],
  "fuel-system": ["دورة البنزين.webp", "MOPC_06_Fuel_System.webp"],
  "brakes": ["MOPC_02_Brakes.webp"],
  "belts-bearings": ["سيور و بلي.webp", "MOPC_01_Belts_and_Bearings.webp"],
  "gaskets-seals": ["جوانات و اويل سيل.webp"],
  "suspension": ["عفشة.webp"],
  "wipers": ["مساحات.webp"],
  "filters": ["MOPC_05_Filters.webp"],
  "mechanical-parts": ["قطع ميكانيكية.webp"],
  "cooling": ["MOPC_04_Cooling_and_AC.webp"],
  "clutch-transmission": ["MOPC_03_Clutch_and_Gearbox.webp"],
};
function errorFrom(response: Response, body: { error?: string }) {
  if (!response.ok) throw Error(body.error || `تعذر حفظ القسم (HTTP ${response.status})`);
}
export function CategoryZipUploader({ categories }: { categories: Category[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  async function uploadZip(file: File) {
    setWorking(true); setErrors([]);
    const failures: string[] = [];
    let completed = 0;
    try {
      if (!file.name.toLowerCase().endsWith(".zip")) throw Error("اختار ملف ZIP اللي فيه صور الأقسام.");
      if (file.size > 30_000_000) throw Error("ملف ZIP أكبر من 30 ميجابايت.");
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file);
      const entries = new Map<string, { name: string; data: { async(type: "blob"): Promise<Blob> } }>();
      zip.forEach((name, data) => {
        if (!data.dir) entries.set(name.split("/").pop()!.normalize("NFKC").trim().toLowerCase(), { name, data });
      });
      const assignments = categories.flatMap((category) => {
        const found = (fileNames[category.slug] || []).map((name) => entries.get(name.normalize("NFKC").trim().toLowerCase())).find(Boolean);
        return found ? [{ category, found }] : [];
      });
      if (!assignments.length) throw Error("ملف ZIP مفيهوش صور بأسماء الأقسام المتوقعة.");
      for (const { category, found } of assignments) {
        setProgress(`جاري رفع صورة ${category.name.ar} (${completed + 1}/${assignments.length})`);
        try {
          const bytes = await found.data.async("blob");
          const original = new File([bytes], found.name, { type: "image/webp" });
          const image = await prepareCatalogImage(original);
          const form = new FormData();
          form.append("image", image);
          const response = await fetch("/api/upload?kind=site", { method: "POST", body: form });
          const uploaded = await catalogUploadResponse(response);
          const saved = await fetch("/api/admin-category-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ json: JSON.stringify({
              slug: category.slug, path: uploaded.path,
              alt: { ar: category.name.ar, en: category.name.en },
            }) }),
          });
          const result = await saved.json().catch(() => ({})) as { error?: string };
          errorFrom(saved, result);
          completed++;
        } catch (e) {
          failures.push(`${category.name.ar}: ${e instanceof Error ? e.message : "تعذر الرفع"}`);
        }
      }
      setErrors(failures);
      setProgress(`تم حفظ صور ${completed} قسم من ${assignments.length} قسم. ${failures.length ? "راجع الأخطاء أدناه." : "حدث الصفحة لعرضها."}`);
      if (completed) window.dispatchEvent(new Event("mopc-category-images-updated"));
    } catch (e) {
      setProgress(e instanceof Error ? e.message : "تعذر قراءة الملف.");
    } finally {
      setWorking(false);
      if (input.current) input.current.value = "";
    }
  }
  return <section dir="rtl" lang="ar" className="panel stack" style={{ marginBottom: 18, padding: 18, borderRadius: 14 }}>
    <h3 style={{ margin: 0 }}>رفع صور الأقسام دفعة واحدة</h3>
    <p style={{ margin: "4px 0 12px" }}>اختار ملف ToWebP.zip. هتتحدد صورة كل قسم تلقائيًا من اسم الملف، مع الاحتفاظ بالصور الأصلية لباقي الأقسام.</p>
    <button type="button" disabled={working} className="button" onClick={() => input.current?.click()}>
      {working ? "جاري رفع الصور..." : "اختيار ZIP ورفع صور الأقسام"}
    </button>
    <input ref={input} type="file" accept=".zip,application/zip" hidden disabled={working}
      onChange={(e) => { const selected=e.target.files?.[0]; if(selected) void uploadZip(selected); }}/>
    <p role="status" style={{ margin: 0 }}>{progress}</p>
    {errors.length > 0 && <div role="alert">{errors.map((e) => <p key={e}>{e}</p>)}</div>}
  </section>;
}
