"use client";
import { useState, useContext } from "react";
import { ProductEditorTab } from "./product-editor-context";
import { ProductApplications } from "./product-applications";
import {
  readApplications,
  applicationSpecs,
  type ProductApplication,
} from "@/lib/product-applications";
import { ApiForm } from "./forms";
import { prepareCatalogImage, catalogUploadResponse } from "@/lib/catalog-photo-client";
import type { Vehicle } from "@/lib/catalog";
export function SimpleProductEditor({
  initial,
  manufacturers,
  categories,
  vehicles,
  selected,
  brands,
  models,
}: {
  initial: any;
  manufacturers: string[];
  categories: { slug: string; name: { ar: string; en: string } }[];
  vehicles: Vehicle[];
  selected: string[];
  brands: { slug: string; name: string; ar?: string }[];
  models: { id: string; brand: string; slug: string; name: { en: string } }[];
}) {
  const [value, setValue] = useState<any>(
    initial.id
      ? initial
      : {
          name: { ar: "", en: "" },
          manufacturer: "GM",
          category: "spare-parts",
          price: 0,
          cost: null,
          sale: null,
          partNumber: "",
          type: "aftermarket",
          status: "draft",
          demo: false,
          orderable: true,
          specs: {
            country_of_origin: "أصلي",
            authenticity: "أصلي",
          },
        },
  );
  const [ids, setIds] = useState(selected);
  const activeTab = useContext(ProductEditorTab);
  const [applications, setApplications] = useState<ProductApplication[]>(() => {
    const saved = readApplications(initial.specs);
    if (saved.length) return saved;
    const groups = new Map<string, number[]>();
    for (const id of selected) {
      const v = vehicles.find((v) => v.id === id);
      const m = models.find((m) => m.brand === v?.brand && m.slug === v?.model);
      if (v && m)
        groups.set(m.id, [...new Set([...(groups.get(m.id) || []), v.year])]);
    }
    return [...groups].map(([model_id, years]) => ({ model_id, years }));
  });
  const [months, setMonths] = useState(initial.specs?.warranty_months ?? "");
  const [makers, setMakers] = useState(manufacturers);
  const availableMakers = [...new Set([...manufacturers, ...makers])];
  const [addBrand, setAddBrand] = useState(false);
  const [newImages, setNewImages] = useState<{ path: string; url: string; name: string }[]>([]);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageDragging, setImageDragging] = useState(false);
  const [imageError, setImageError] = useState("");
  async function addImages(files: File[]) {
    if (!files.length || imageBusy) return;
    const remaining = 10 - newImages.length;
    if (remaining <= 0) { setImageError("الحد الأقصى 10 صور للمنتج."); return; }
    setImageBusy(true);
    setImageError("");
    const errors: string[] = [];
    for (const file of files.slice(0, remaining)) {
      try {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
          throw Error("صيغة الصورة لازم تكون JPG أو PNG أو WebP.");
        if (file.size > 5_000_000) throw Error("حجم الصورة أكبر من 5 ميجابايت.");
        const prepared = await prepareCatalogImage(file);
        const form = new FormData();
        form.append("image", prepared);
        const response = await fetch("/api/upload?kind=catalog", { method: "POST", body: form });
        const data = await catalogUploadResponse(response);
        setNewImages((current) => [...current, { path: data.path, url: data.url, name: file.name }]);
      } catch (error) {
        errors.push(file.name + ": " + (error instanceof Error ? error.message : "فشل رفع الصورة"));
      }
    }
    if (files.length > remaining) errors.push("مسموح بـ10 صور للمنتج كحد أقصى.");
    setImageError(errors.join(" • "));
    setImageBusy(false);
  }
  function validationIssues() {
    const issues: string[] = [];
    if (!value.name.en?.trim()) issues.push("اسم قطعة الغيار بالإنجليزي");
    if (!value.name.ar?.trim()) issues.push("اسم قطعة الغيار بالعربي");
    if (!value.manufacturer?.trim()) issues.push("الشركة المصنعة");
    if (!value.category) issues.push("فئة القطعة");
    if (!value.partNumber?.trim()) issues.push("رقم القطعة");
    if (value.price == null || !Number.isFinite(value.price) || value.price < 0)
      issues.push("السعر الأساسي لازم يكون رقم صحيح غير سالب");
    if (value.sale != null && value.price != null && value.sale >= value.price)
      issues.push("سعر الخصم لازم يكون أقل من السعر الأساسي");
    if (months !== "" && (!Number.isInteger(Number(months)) || Number(months) < 1 || Number(months) > 600))
      issues.push("الضمان لازم يكون من شهر إلى 600 شهر، أو سيبه فارغ");
    if (imageBusy) issues.push("استنى لما رفع الصور يخلص");
    return issues;
  }
  return (
    <section className="panel stack admin-product-editor" lang="ar" dir="rtl">
      <h2>
        {activeTab === "vehicles"
          ? "اختيار العربيات والسنين"
          : value.id
            ? "تعديل المنتج"
            : "إضافة منتج جديد"}
      </h2>
      {activeTab === "vehicles" &&
        (!value.name.en.trim() ||
          !value.name.ar.trim() ||
          !value.manufacturer.trim() ||
          !value.category ||
          !value.partNumber.trim()) && (
          <p>
            كمّل الحقول المطلوبة في بيانات المنتج قبل الحفظ. تقدر تختار العربيات
            والسنين دلوقتي.
          </p>
        )}
      {applications.some((a) => !a.years.length) && (
        <p className="muted">أي موديل من غير سنين محددة هيتحفظ متوافق مع كل سنين الموديل.</p>
      )}
      <ApiForm
        action="admin-product"
        label={imageBusy ? "جاري رفع الصور…" : "حفظ المنتج"}
        disabled={imageBusy}
        validate={validationIssues}
        extra={{
          json: JSON.stringify({
            ...value,
            automatic: true,
            fitments: ids,
            applications,
            ...(!value.id && newImages.length ? {
              images: newImages.map((image) => ({
                path: image.path,
                alt: { ar: value.name.ar.trim() || image.name, en: value.name.en.trim() || image.name },
              })),
            } : {}),
            specs: applicationSpecs(value.specs || {}, applications),
            warrantyMonths: months === "" ? null : Number(months),
            addBrand,
          }),
        }}
      >
        <div hidden={activeTab !== "details"}>
          <div className="stack">
            {(["en", "ar"] as const).map((lang) => (
              <label key={lang}>
                اسم قطعة الغيار · {lang}
                <input
                  required
                  maxLength={200}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  value={value.name[lang]}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      name: { ...value.name, [lang]: e.target.value },
                    })
                  }
                />
              </label>
            ))}
            <label>
              الشركة المصنعة — ابحث أو اختار
              <input
                required
                list="item-brands"
                maxLength={100}
                value={value.manufacturer}
                onChange={(e) => {
                  setValue({ ...value, manufacturer: e.target.value });
                  setAddBrand(false);
                }}
              />
              <datalist id="item-brands">
                {availableMakers.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </label>
            {value.manufacturer.trim() &&
              !availableMakers.includes(value.manufacturer.trim()) && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setMakers([...makers, value.manufacturer.trim()]);
                    setAddBrand(true);
                  }}
                >
                  Add “{value.manufacturer.trim()}” as a new item brand
                </button>
              )}
            <label>
              فئة القطعة
              <select
                required
                value={value.category || "spare-parts"}
                onChange={(e) =>
                  setValue({ ...value, category: e.target.value })
                }
              >
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name.ar} · {category.name.en}
                  </option>
                ))}
              </select>
            </label>
            <label>
              الضمان بالشهور (اتركه فارغًا لو مش متوفر)
              <input
                type="number"
                min={1}
                max={600}
                step={1}
                value={months}
                onChange={(e) => setMonths(e.target.value)}
              />
            </label>
            <label>
              بلد المنشأ
              <input
                maxLength={100}
                value={value.specs?.country_of_origin ?? ""}
                onChange={(e) =>
                  setValue({
                    ...value,
                    specs: {
                      ...value.specs,
                      country_of_origin: e.target.value,
                    },
                  })
                }
              />
            </label>
            <label>
              رقم القطعة
              <input
                required
                maxLength={100}
                value={value.partNumber}
                onChange={(e) =>
                  setValue({ ...value, partNumber: e.target.value })
                }
              />
            </label>
            {(["price", "sale", "cost"] as const).map((key) => (
              <label key={key}>
                {
                  {
                    price: "السعر الأساسي",
                    sale: "السعر بعد الخصم (اختياري)",
                    cost: "سعر التكلفة",
                  }[key]
                }{" "}
                · EGP
                <input
                  required={key === "price"}
                  type="number"
                  min={0}
                  step="0.01"
                  value={value[key] == null ? "" : value[key] / 100}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      [key]:
                        e.target.value === ""
                          ? null
                          : Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </label>
            ))}
            <label>
              Type
              <select
                value={value.type}
                onChange={(e) => setValue({ ...value, type: e.target.value })}
              >
                <option value="oem">أصلي</option>
                <option value="aftermarket">بديل Aftermarket</option>
              </select>
            </label>
            <label>
              Status
              <select
                value={value.status}
                onChange={(e) => setValue({ ...value, status: e.target.value })}
              >
                <option value="draft">مسودة</option>
                <option value="published">منشور</option>
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={value.orderable}
                onChange={(e) =>
                  setValue({ ...value, orderable: e.target.checked })
                }
              />
              متاح للطلب
            </label>
            <details className="stack">
              <summary>إعدادات إضافية: حالة المنتج وSEO</summary>
              <p>
                بيانات البحث بتتولد تلقائيًا، وتقدر تخصصها من هنا. إتاحة الطلب
                بتتحدد من الاختيار الموجود فوق.
              </p>
              <label>
                Verified condition
                <select
                  value={
                    value.specs?.product_condition ?? value.condition ?? ""
                  }
                  onChange={(e) =>
                    setValue({
                      ...value,
                      specs: {
                        ...value.specs,
                        product_condition: e.target.value,
                      },
                    })
                  }
                >
                  <option value="">Unknown</option>
                  <option value="new">New</option>
                  <option value="used">Used</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={value.seo?.manual === true}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      seo: { ...value.seo, manual: e.target.checked },
                    })
                  }
                />
                Override generated search titles and descriptions
              </label>
              {value.seo?.manual &&
                (["ar", "en"] as const).map((lang) => (
                  <div className="stack" key={lang}>
                    <label>
                      Search title · {lang}
                      <input
                        maxLength={200}
                        dir={lang === "ar" ? "rtl" : "ltr"}
                        value={value.seo?.title?.[lang] ?? ""}
                        onChange={(e) =>
                          setValue({
                            ...value,
                            seo: {
                              ...value.seo,
                              title: {
                                ar: "",
                                en: "",
                                ...value.seo?.title,
                                [lang]: e.target.value,
                              },
                            },
                          })
                        }
                      />
                    </label>
                    <label>
                      Search description · {lang}
                      <textarea
                        maxLength={500}
                        dir={lang === "ar" ? "rtl" : "ltr"}
                        value={value.seo?.description?.[lang] ?? ""}
                        onChange={(e) =>
                          setValue({
                            ...value,
                            seo: {
                              ...value.seo,
                              description: {
                                ar: "",
                                en: "",
                                ...value.seo?.description,
                                [lang]: e.target.value,
                              },
                            },
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
            </details>
            <div className="stack" style={{ gap: 10 }}>
              <strong>صور المنتج (سحب وإفلات)</strong>
              {value.id ? (
                <p className="muted">صور المنتجات المحفوظة تقدر ترفعها بالسحب والإفلات من تبويب «الصور» فوق.</p>
              ) : (
                <>
                  <div
                    role="group"
                    aria-label="رفع صور المنتج بالسحب والإفلات"
                    onDragOver={(event) => { event.preventDefault(); if (!imageBusy) setImageDragging(true); }}
                    onDragLeave={() => setImageDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setImageDragging(false);
                      void addImages(Array.from(event.dataTransfer.files));
                    }}
                    style={{
                      border: "2px dashed " + (imageDragging ? "#9b8252" : "#cdd5dd"),
                      background: imageDragging ? "#f8f3e9" : "#f8fafb",
                      padding: "18px 14px",
                      borderRadius: 12,
                      textAlign: "center",
                    }}
                  >
                    <p>{imageBusy ? "جاري رفع الصور…" : "اسحب الصور هنا أو اختارها من جهازك"}</p>
                    <p className="muted">JPG / PNG / WebP · حتى 5 ميجابايت للصورة · 10 صور كحد أقصى. هتتحفظ مع المنتج.</p>
                    <input
                      aria-label="اختيار صور للمنتج الجديد"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={imageBusy || newImages.length >= 10}
                      onChange={(event) => {
                        const files = Array.from(event.currentTarget.files ?? []);
                        event.currentTarget.value = "";
                        void addImages(files);
                      }}
                    />
                  </div>
                  {!!newImages.length && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                      {newImages.map((image) => (
                        <div key={image.path} style={{ width: 110, border: "1px solid #dde3e9", borderRadius: 9, padding: 6 }}>
                          {image.url && <img src={image.url} alt={image.name} style={{ width: "100%", height: 72, objectFit: "contain" }} />}
                          <button type="button" disabled={imageBusy}
                            onClick={() => setNewImages((items) => items.filter((item) => item.path !== image.path))}
                            style={{ fontSize: 12, color: "#a33732" }}
                          >إزالة</button>
                        </div>
                      ))}
                    </div>
                  )}
                  {imageError && <p role="alert" style={{ color: "#a33732" }}>{imageError}</p>}
                </>
              )}
            </div>
            <p>
              SKU, product URL, Arabic/English descriptions and SEO are
              generated when you save.
              {value.id ? ` SKU: ${value.sku}. Existing URL is preserved.` : ""}
            </p>
          </div>
        </div>
        <div hidden={activeTab !== "vehicles"}>
          <ProductApplications
            brands={brands}
            models={models}
            vehicles={vehicles}
            applications={applications}
            onChange={(next) => {
              setApplications(next);
              setIds(
                ids.filter((id) => {
                  const v = vehicles.find((v) => v.id === id);
                  return next.some((a) => {
                    const m = models.find((m) => m.id === a.model_id);
                    return (
                      m?.brand === v?.brand &&
                      m?.slug === v?.model &&
                      a.years.includes(v?.year ?? 0)
                    );
                  });
                }),
              );
            }}
            exactIds={ids}
            onExactChange={setIds}
          />
        </div>
      </ApiForm>
    </section>
  );
}
