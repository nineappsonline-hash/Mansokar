"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Search,
  Plus,
  Image,
  CarFront,
  Tags,
  FileSpreadsheet,
  SlidersHorizontal,
  ArrowRight, ArrowUpLeft,
} from "lucide-react";
import type { Vehicle } from "@/lib/catalog";
import { readApplications } from "@/lib/product-applications";
import { ApiForm } from "./forms";
import { AdminCategories } from "./admin-categories";
import { ProductEditorTab } from "./product-editor-context";
import styles from "./admin-products.module.css";
export function AdminProducts({
  products,
  images,
  fitments,
  vehicles,
  carBrands,
  carModels,
  selectedId,
  manufacturers,
  categories,
  categoryImages,
  initialView = "products",
  initialTab = "details",
  editor,
  photos,
  excel,
}: {
  products: {
    id: string;
    sku: string;
    name: { ar: string; en: string };
    manufacturer: string;
    category: string;
    status: string;
    price?: number;
    sale?: number | null;
    specs?: Record<string, string>;
  }[];
  images: Record<string, { url: string; count: number }>;
  fitments: { product_id: string; vehicle_config_id: string }[];
  vehicles: Vehicle[];
  carBrands: { slug: string; name: string; ar?: string }[];
  carModels: {
    id: string;
    brand: string;
    slug: string;
    name: { ar: string; en: string };
  }[];
  selectedId?: string;
  manufacturers: string[];
  categories: { slug: string; name: { ar: string; en: string } }[];
  categoryImages: Record<
    string,
    { path: string; url?: string; alt: { ar: string; en: string } }
  >;
  initialView?: string;
  initialTab?: string;
  editor: React.ReactNode;
  photos: React.ReactNode;
  excel: React.ReactNode;
}) {
  const [view, setView] = useState(initialView),
    [tab, setTab] = useState(initialTab),
    [query, setQuery] = useState(""),
    [brandQuery, setBrandQuery] = useState(""),
    [newBrand, setNewBrand] = useState(""),
    [carMake, setCarMake] = useState(""),
    [carModel, setCarModel] = useState(""),
    [carYear, setCarYear] = useState(""),
    [itemBrand, setItemBrand] = useState(""),
    [categoryFilter, setCategoryFilter] = useState(""),
    [photoFilter, setPhotoFilter] = useState("all"),
    [statusFilter, setStatusFilter] = useState("all"),
    [showFilters, setShowFilters] = useState(false),
    [listPage, setListPage] = useState(1);
  useEffect(() => {
    setView(window.location.hash === "#product-editor" ? "edit" : initialView);
  }, [initialView, selectedId]);
  useEffect(() => setTab(initialTab), [initialTab]);
  const selected = products.find((p) => p.id === selectedId);
  const router = useRouter();
  function navigate(nextView: string, nextTab = tab) {
    setView(nextView);
    setTab(nextTab);
    const params = new URLSearchParams({ module: "products" });
    if (selectedId && nextView === "edit") params.set("id", selectedId);
    if (nextView !== "products") params.set("view", nextView);
    if (nextTab !== "details") params.set("tab", nextTab);
    // Tab/view changes must not trigger a Next.js server navigation.
    // Re-fetching the server editor element remounts SimpleProductEditor and
    // discards unsaved names, prices, images and vehicle selections.
    // Keep the URL shareable without remounting the current form.
    window.history.replaceState(
      window.history.state,
      "",
      "/admin?" + params.toString(),
    );
  }

  const vehicleById = useMemo(
    () => new Map(vehicles.map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );
  const fitmentsByProduct = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const fitment of fitments) {
      const current = map.get(fitment.product_id) ?? [];
      current.push(fitment.vehicle_config_id);
      map.set(fitment.product_id, current);
    }
    return map;
  }, [fitments]);
  const modelById = useMemo(
    () => new Map(carModels.map((model) => [model.id, model])),
    [carModels],
  );
  const applicationsByProduct = useMemo(() => {
    const map = new Map<string, ReturnType<typeof readApplications>>();
    for (const product of products)
      map.set(product.id, readApplications(product.specs ?? {}));
    return map;
  }, [products]);
  const applicationCarsByProduct = useMemo(() => {
    const map = new Map<
      string,
      { brand: string; model: string; year: number }[]
    >();
    for (const [productId, applications] of applicationsByProduct) {
      const cars: { brand: string; model: string; year: number }[] = [];
      for (const application of applications) {
        const model = modelById.get(application.model_id);
        if (!model) continue;
        for (const year of application.years)
          cars.push({ brand: model.brand, model: model.slug, year });
      }
      map.set(productId, cars);
    }
    return map;
  }, [applicationsByProduct, modelById]);
  const applicationCars = useMemo(
    () => [...applicationCarsByProduct.values()].flat(),
    [applicationCarsByProduct],
  );
  const fittedVehicles = useMemo(() => {
    const fitted = new Set(
      fitments.map((fitment) => fitment.vehicle_config_id),
    );
    return vehicles.filter((vehicle) => fitted.has(vehicle.id));
  }, [fitments, vehicles]);
  const filterVehicles = useMemo(
    () => [
      ...fittedVehicles.map(({ brand, model, year }) => ({
        brand,
        model,
        year,
      })),
      ...applicationCars,
    ],
    [applicationCars, fittedVehicles],
  );
  const makes = useMemo(
    () =>
      [...new Set(filterVehicles.map((vehicle) => vehicle.brand))].sort(
        (a, b) => makeName(a).localeCompare(makeName(b)),
      ),
    [carBrands, filterVehicles],
  );
  const models = useMemo(
    () =>
      carMake
        ? [
            ...new Set(
              filterVehicles
                .filter((vehicle) => vehicle.brand === carMake)
                .map((vehicle) => vehicle.model),
            ),
          ].sort((a, b) =>
            modelName(carMake, a).localeCompare(modelName(carMake, b)),
          )
        : [],
    [carMake, carModels, filterVehicles],
  );
  const years = useMemo(
    () =>
      carModel
        ? [
            ...new Set(
              filterVehicles
                .filter(
                  (vehicle) =>
                    vehicle.brand === carMake && vehicle.model === carModel,
                )
                .map((vehicle) => vehicle.year),
            ),
          ].sort((a, b) => b - a)
        : [],
    [carMake, carModel, filterVehicles],
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((p) => {
      if (
        needle &&
        !`${p.sku} ${p.name.en} ${p.name.ar}`.toLowerCase().includes(needle)
      )
        return false;
      if (itemBrand && p.manufacturer !== itemBrand) return false;
      if (categoryFilter && p.category !== categoryFilter) return false;
      const pictureCount = images[p.id]?.count ?? 0;
      if (photoFilter === "with" && !pictureCount) return false;
      if (photoFilter === "without" && pictureCount) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (carMake || carModel || carYear) {
        const matchesVehicle = (vehicle: {
          brand: string;
          model: string;
          year: number;
        }) =>
          Boolean(
            (!carMake || vehicle.brand === carMake) &&
            (!carModel || vehicle.model === carModel) &&
            (!carYear || String(vehicle.year) === carYear),
          );
        const exactFit = (fitmentsByProduct.get(p.id) ?? []).some((id) => {
          const vehicle = vehicleById.get(id);
          return Boolean(vehicle && matchesVehicle(vehicle));
        });
        const modelYearFit = (applicationCarsByProduct.get(p.id) ?? []).some(
          matchesVehicle,
        );
        const allYearsModelFit = (applicationsByProduct.get(p.id) ?? []).some(
          (application) => {
            if (application.years.length) return false;
            const model = modelById.get(application.model_id);
            return Boolean(
              model &&
              (!carMake || model.brand === carMake) &&
              (!carModel || model.slug === carModel),
            );
          },
        );
        if (!exactFit && !modelYearFit && !allYearsModelFit) return false;
      }
      return true;
    });
  }, [
    applicationCarsByProduct,
    carMake,
    carModel,
    carYear,
    categoryFilter,
    fitmentsByProduct,
    images,
    itemBrand,
    modelById,
    photoFilter,
    products,
    query,
    statusFilter,
    vehicleById,
  ]);
  const pageSize=25;
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize));
  const currentPage=Math.min(listPage,pageCount);
  const visibleProducts=filtered.slice((currentPage-1)*pageSize,currentPage*pageSize);
  useEffect(()=>setListPage(1),[query,carMake,carModel,carYear,itemBrand,categoryFilter,photoFilter,statusFilter]);
  const categoryNames=useMemo(()=>new Map(categories.map(c=>[c.slug,c.name.ar||c.name.en])),[categories]);
  const hasFilters = Boolean(
    carMake ||
    carModel ||
    carYear ||
    itemBrand ||
    categoryFilter ||
    photoFilter !== "all" ||
    statusFilter !== "all",
  );
  function makeName(slug: string) {
    return carBrands.find((brand) => brand.slug === slug)?.name || slug;
  }
  function modelName(make: string, slug: string) {
    return (
      carModels.find((model) => model.brand === make && model.slug === slug)
        ?.name.en || slug
    );
  }
  function makeLabel(slug: string) {
    const brand = carBrands.find((brand) => brand.slug === slug);
    if (!brand) return slug;
    return brand.ar && brand.ar !== brand.name
      ? `${brand.name} — ${brand.ar}`
      : brand.name;
  }
  function modelLabel(make: string, slug: string) {
    const model = carModels.find(
      (model) => model.brand === make && model.slug === slug,
    );
    if (!model) return slug;
    return model.name.ar && model.name.ar !== model.name.en
      ? `${model.name.en} — ${model.name.ar}`
      : model.name.en;
  }
  function changeMake(value: string) {
    setCarMake(value);
    setCarModel("");
    setCarYear("");
  }
  function changeModel(value: string) {
    setCarModel(value);
    setCarYear("");
  }
  return (
    <div className="stack admin-products-redesign" lang="ar" dir="rtl">
      <nav className={styles.tabs} aria-label="إدارة الكتالوج">
        <button
          type="button"
          aria-current={view === "products" || view === "edit" ? "page" : undefined}
          onClick={() => navigate("products")}
        >
          <Package size={17} />
          المنتجات <span>{products.length.toLocaleString("en-US")}</span>
        </button>
        <button
          type="button"
          aria-current={view === "brands" ? "page" : undefined}
          onClick={() => navigate("brands")}
        >
          <Tags size={17} />
          الشركات المصنعة
        </button>
        <button
          type="button"
          aria-current={view === "categories" ? "page" : undefined}
          onClick={() => navigate("categories")}
        >
          <Tags size={17} />
          الأقسام
        </button>
        <button
          type="button"
          aria-current={view === "excel" ? "page" : undefined}
          onClick={() => navigate("excel")}
        >
          <FileSpreadsheet size={17} />
          Excel
        </button>
      </nav>
      <div hidden={view !== "products"}>
          <section className={`panel stack ${styles.catalogList}`}>
            <div className={styles.listHeading}>
              <h2>
                قائمة المنتجات
                <span className={styles.count}>
                  {filtered.length}/{products.length}
                </span>
              </h2>
              <Link
                className={styles.addProduct}
                href="/admin?module=products&view=edit"
              >
                <Plus size={16} aria-hidden="true" /> منتج جديد
              </Link>
            </div>
            <div className={styles.listToolbar}><label className={styles.search}>
              <Search size={16} />
              <input
                aria-label="البحث عن المنتجات"
                placeholder="ابحث باسم القطعة أو رقم SKU…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={styles.filterToggle}
              aria-expanded={showFilters}
              aria-controls="catalog-advanced-filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" /> الفلاتر{" "}
              {hasFilters ? "· مفعلة" : ""}
            </button></div>
            <div
              id="catalog-advanced-filters"
              className={styles.filters}
              hidden={!showFilters}
            >
              <select
                aria-label="تصفية حسب ماركة العربية"
                value={carMake}
                onChange={(e) => changeMake(e.target.value)}
              >
                <option value="">كل ماركات العربيات</option>
                {makes.map((make) => (
                  <option key={make} value={make}>
                    {makeLabel(make)}
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية حسب موديل العربية"
                value={carModel}
                disabled={!carMake}
                onChange={(e) => changeModel(e.target.value)}
              >
                <option value="">كل الموديلات</option>
                {models.map((model) => (
                  <option key={model} value={model}>
                    {modelLabel(carMake, model)}
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية حسب سنة العربية"
                value={carYear}
                disabled={!carModel}
                onChange={(e) => setCarYear(e.target.value)}
              >
                <option value="">كل السنين</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية حسب الشركة المصنعة"
                value={itemBrand}
                onChange={(e) => setItemBrand(e.target.value)}
              >
                <option value="">كل الشركات المصنعة</option>
                {manufacturers.map((manufacturer) => (
                  <option key={manufacturer} value={manufacturer}>
                    {manufacturer}
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية حسب القسم"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">كل الأقسام</option>
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name.ar || category.name.en}
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية حسب الصور"
                value={photoFilter}
                onChange={(e) => setPhotoFilter(e.target.value)}
              >
                <option value="all">كل الصور</option>
                <option value="with">بصور</option>
                <option value="without">بدون صور</option>
              </select>
              <select
                aria-label="تصفية حسب حالة النشر"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">كل الحالات</option>
                <option value="published">منشور</option>
                <option value="draft">مسودة</option>
              </select>
            </div>
            {hasFilters && (
              <button
                type="button"
                className={styles.clearFilters}
                onClick={() => {
                  setCarMake("");
                  setCarModel("");
                  setCarYear("");
                  setItemBrand("");
                  setCategoryFilter("");
                  setPhotoFilter("all");
                  setStatusFilter("all");
                }}
              >
                مسح الفلاتر
              </button>
            )}

            <div className={styles.catalogTable}>
              <table>
                <thead><tr><th>المنتج</th><th>SKU</th><th>الشركة</th><th>السعر</th><th>الحالة</th><th><span className="sr-only">التعديل</span></th></tr></thead>
                <tbody>{visibleProducts.map((p) => {
                  const picture = images[p.id];
                  const href = `/admin?module=products&id=${encodeURIComponent(p.id)}&view=edit`;
                  return <tr key={p.id}>
                    <td><Link href={href} className={styles.catalogName}>
                      <span className={styles.thumb}>{picture?.url ? <img src={picture.url} alt="" loading="lazy"/> : <Image size={20} aria-hidden="true"/>}</span>
                      <span><strong>{p.name.ar || p.name.en}</strong><small>{categoryNames.get(p.category) || p.category}</small></span>
                    </Link></td>
                    <td data-label="SKU"><bdi>{p.sku}</bdi></td>
                    <td data-label="الشركة"><bdi>{p.manufacturer}</bdi></td>
                    <td data-label="السعر"><strong>{p.price == null ? "—" : `${(Number(p.sale ?? p.price)/100).toLocaleString("en-EG",{maximumFractionDigits:2})} ج.م`}</strong></td>
                    <td data-label="الحالة"><span className={p.status==="published"?styles.published:styles.draft}>{p.status==="published"?"منشور":p.status==="draft"?"مسودة":p.status}</span></td>
                    <td><Link href={href} className={styles.editLink} aria-label={`تعديل ${p.name.ar || p.name.en}`}>تعديل <ArrowUpLeft size={15}/></Link></td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            {filtered.length > pageSize && <nav className={styles.catalogPagination} aria-label="صفحات المنتجات">
              <span>عرض {(currentPage-1)*pageSize+1}–{Math.min(currentPage*pageSize,filtered.length)} من {filtered.length}</span>
              <div><button type="button" disabled={currentPage<=1} onClick={()=>setListPage(currentPage-1)}>السابق</button><strong>{currentPage} / {pageCount}</strong><button type="button" disabled={currentPage>=pageCount} onClick={()=>setListPage(currentPage+1)}>التالي</button></div>
            </nav>}
            {!filtered.length && (
              <p>
                {hasFilters || query
                  ? "مفيش منتجات مطابقة للفلاتر المحددة."
                  : "مفيش منتجات لسه. أضف أول منتج."}
              </p>
            )}
          </section>
      </div>
      <div hidden={view !== "edit"}>
          <div className={`stack ${styles.editorPane}`} id="product-editor">
            <Link href="/admin?module=products" className={styles.backLink}><ArrowRight size={17}/> رجوع لقائمة المنتجات</Link>
            <div className={styles.context}>
              <div>
                <h2>{selected?.name.ar || selected?.name.en || "منتج جديد"}</h2>
                {selected && (
                  <p dir="ltr">
                    {selected.sku} · {selected.manufacturer}
                  </p>
                )}
              </div>
              {selected && (
                <DeleteProduct
                  id={selected.id}
                  label={`${selected.name.en} (${selected.sku})`}
                />
              )}
            </div>
            <nav className={styles.productTabs} aria-label="أدوات تعديل المنتج">
              <button
                type="button"
                aria-current={tab === "details" ? "page" : undefined}
                onClick={() => navigate(view, "details")}
              >
                <Package size={17} />
                بيانات المنتج
              </button>
              <button
                type="button"
                aria-current={tab === "vehicles" ? "page" : undefined}
                onClick={() => navigate(view, "vehicles")}
              >
                <CarFront size={17} />
                العربيات والسنين
              </button>
              <button
                type="button"
                aria-current={tab === "photos" ? "page" : undefined}
                onClick={() => navigate(view, "photos")}
              >
                <Image size={17} />
                الصور
              </button>
            </nav>
            <div hidden={tab === "photos"}>
              <ProductEditorTab.Provider value={tab}>
                {editor}
              </ProductEditorTab.Provider>
            </div>
            <div hidden={tab !== "photos"}>
              {selected ? (
                photos
              ) : (
                <div className="panel stack">
                  <h2>صور المنتج</h2>
                  <p>احفظ بيانات المنتج الأول لرفع الصور.</p>
                  <button
                    type="button"
                    className="button"
                    onClick={() => navigate(view, "details")}
                  >
                    بيانات المنتج
                  </button>
                </div>
              )}
            </div>
          </div>
      </div>
      <div hidden={view !== "brands"}>
        <div className={styles.brandLayout}>
          <section className="panel stack">
            <h2>الشركات المصنعة</h2>

            <label>
              بحث عن شركة
              <input
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
                placeholder="اسم الشركة…"
              />
            </label>
            <div className={styles.brands}>
              {manufacturers
                .filter((m) =>
                  m.toLowerCase().includes(brandQuery.toLowerCase()),
                )
                .map((m) => (
                  <span key={m}>{m}</span>
                ))}
            </div>
          </section>
          <section className="panel stack">
            <h2>شركة جديدة</h2>
            <ApiForm
              action="admin-taxonomy"
              label="إضافة الشركة"
              extra={{
                json: JSON.stringify({
                  kind: "manufacturer",
                  name: newBrand.trim(),
                }),
              }}
            >
              <label>
                اسم الشركة
                <input
                  required
                  maxLength={100}
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                />
              </label>
            </ApiForm>
          </section>
        </div>
      </div>
      <div hidden={view !== "categories"}>
        <AdminCategories
          categories={categories}
          images={categoryImages}
          products={products}
        />
      </div>
      <div hidden={view !== "excel"}>{excel}</div>
    </div>
  );
}

function DeleteProduct({ id, label }: { id: string; label: string }) {
  const [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const router = useRouter();
  return (
    <div className={styles.deleteControl}>
      {!confirm ? (
        <button
          type="button"
          className={styles.deleteButton}
          onClick={() => {
            setConfirm(true);
            setError("");
          }}
        >
          حذف المنتج
        </button>
      ) : (
        <div
          className={styles.confirm}
          role="group"
          aria-label={`تأكيد حذف ${label}`}
        >
          <p>حذف {label}؟ لا يمكن التراجع.</p>
          <div>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const response = await fetch("/api/admin-delete-product", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id }),
                  });
                  const result = await response.json();
                  if (!response.ok) throw Error(result.error);
                  router.push("/admin?module=products");
                  router.refresh();
                } catch (e) {
                  setError(e instanceof Error ? e.message : "تعذر الحذف");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "جاري الحذف…" : "تأكيد الحذف"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirm(false);
                setError("");
              }}
            >
              إلغاء
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
