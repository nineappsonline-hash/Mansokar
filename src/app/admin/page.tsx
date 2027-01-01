import { storeActivityReport } from "@/lib/native/store-activity";
import { recentOrderFeedback } from "@/lib/native/order-feedback";
import { nativeEnv } from "@/lib/native/client";
import "./admin-overrides.css";
import { orderSearchTerm } from "@/lib/admin-order-search";
import { AdminCheckoutReadiness } from "@/components/admin-checkout-readiness";
import { AdminOverview } from "@/components/admin-overview";
import { AdminOperations } from "@/components/admin-operations";
import { AdminAbandonedCarts } from "@/components/admin-abandoned-carts";
import { AdminCoupon } from "@/components/admin-coupon";
import { AdminSeo } from "@/components/admin-seo";
import { AdminProducts } from "@/components/admin-products";
import { redirect } from "next/navigation";
import { AdminWorkspace, AdminSignIn } from "@/components/admin-workspace";
import { SimpleProductEditor } from "@/components/simple-product-editor";
import {
  ShippingRateEditor,
  FreeShippingEditor,
} from "@/components/admin-shipping";
import { governorates } from "@/lib/shipping";
import { AdminVehicles } from "@/components/admin-vehicles";
import { HeroSlidesEditor } from "@/components/admin-hero-slides";
import { AdminCustomers } from "@/components/admin-customers";
import { AdminReports } from "@/components/admin-reports";
import Link from "next/link";
import {
  requireAdmin,
  service,
  configured,
  allRows,
  vehicleCatalog,
  siteMedia,
  categoryImageUrls,
  categoryImageFromSeo,
} from "@/lib/db";
import { AuthForm, ApiForm } from "@/components/forms";
import {
  Importer,
  ImageManager,
  BrandingMedia,
  MerchantForm,
  RelationsEditor,
} from "@/components/admin-editor";
import { money } from "@/lib/catalog";
import { readApplications } from "@/lib/product-applications";
import { AdminOrdersTable } from "@/components/admin-orders-table";
import { isRemoteImageUrl } from "@/lib/image-links";
const orderStatusLabels: Record<string, string> = {
  pending_confirmation: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  processing: "جارٍ التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  returned: "مرتجع",
};
const paymentStatusLabels: Record<string, string> = {
  unpaid: "لم يتم الدفع",
  pending: "بانتظار الدفع",
  paid: "مدفوع",
  failed: "فشل الدفع",
  refunded: "مسترد",
  partially_refunded: "مسترد جزئيًا",
};
const allowedNextOrderStatuses: Record<string, string[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};
const humanStatus = (value: string, labels: Record<string, string>) =>
  labels[value] ?? value.replaceAll("_", " ");
export const dynamic = "force-dynamic";
export const metadata = {
  title: "إدارة متجر MOPC",
  robots: { index: false, follow: false },
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    module?: string;
    id?: string;
    from?: string;
    to?: string;
    q?: string;
    page?: string;
    view?: string;
    tab?: string;
    status?: string;
    payment?: string;
  }>;
}) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return (
      <AdminSignIn>
        <AuthForm
          locale="ar"
          configured={configured()}
          allowSignup={false}
          destination="admin"
        />
      </AdminSignIn>
    );
  }
  const {
    module = "overview",
    id,
    from,
    to,
    q,
    page,
    view,
    tab,
    status,
    payment,
  } = await searchParams;
  if (["images", "fitments", "taxonomy", "import"].includes(module)) {
    const destination = new URLSearchParams({ module: "products" });
    if (id && module !== "taxonomy") destination.set("id", id);
    if (module === "images") destination.set("tab", "photos");
    if (module === "fitments") destination.set("tab", "vehicles");
    if (module === "taxonomy") destination.set("view", "brands");
    if (module === "import") destination.set("view", "excel");
    redirect("/admin?" + destination.toString());
  }
  if (
    ![
      "overview",
      "reports",
      "seo",
      "analytics",
      "products",
      "customers",
      "hero-slideshow",
      "branding",
      "recommendations",
      "campaigns",
      "shipping",
      "cms",
      "orders",
      "abandoned-carts",
      "payments",
      "inventory",
      "audit",
      "messages",
      "inquiries",
      "vehicles",
      "promotions",
      "settings",
    ].includes(module)
  )
    redirect("/admin");
  const db = service();
  let content: React.ReactNode;
  if (module === "overview") {
    content = (
      <div className="stack">
        <AdminOverview />
        <AdminCheckoutReadiness />
      </div>
    );
  } else if (module === "payments" || module === "inventory" || module === "audit") {
    content = <AdminOperations view={module} search={q ?? ""} page={page ?? "1"} status={status} />;
  } else if (module === "reports") {
    content = <AdminReports module={module} from={from} to={to} />;
  } else if (module === "seo") content = <AdminSeo view={view} />;
  else if (module === "analytics") {
    const report = await storeActivityReport(nativeEnv().DB);
    const labels: Record<string,string> = {organic:"محركات البحث",ai_referral:"إحالات الذكاء الاصطناعي",referral:"مواقع أخرى",direct:"مباشر",unknown:"غير معروف",unattributed:"غير منسوب"};
    const counts = (source:string,event:string)=>report.events.find(x=>x.source===source&&x.event===event)?.count??0;
    content = <div className="stack" dir="rtl" lang="ar">
      <section className="panel stack">
        <h2>إحصاءات المتجر · آخر 28 يومًا</h2>
        <p>من {report.from} بتوقيت UTC. {process.env.MOPC_ACTIVITY_ENABLED==="true"?"القياس مفعّل":"القياس متوقف"}. التفاعلات من الزوار الموافقين فقط؛ الأعداد ليست عدد زوار فريدين أو معدل تحويل. الطلبات المدفوعة من قاعدة الطلبات الفعلية، وليس من أحداث المتصفح.</p>
        <div style={{overflowX:"auto"}}><table><thead><tr><th>المصدر</th><th>مشاهدات الصفحات</th><th>مشاهدات المنتجات</th><th>إضافة للسلة</th><th>بدء الطلب</th><th>طلبات غير ملغاة</th><th>مدفوعة</th><th>إجمالي مدفوع (جنيه)</th></tr></thead>
        <tbody>{Object.entries(labels).map(([source,label])=>{
          const orders=report.orders.find(x=>x.source===source);
          return <tr key={source}><th>{label}</th>{["page_view","view_item","add_to_cart","begin_checkout"].map(event=><td key={event}>{source==="unattributed"?"—":counts(source,event)}</td>)}<td>{orders?.orders??0}</td><td>{orders?.paid_orders??0}</td><td>{((orders?.paid_total??0)/100).toLocaleString("ar-EG")}</td></tr>;
        })}</tbody></table></div>
        <p className="muted">مصدر الذكاء الاصطناعي يعتمد على الإحالات الظاهرة فقط؛ Google AI Overviews جزء من نتائج Google ولا يمكن عزله هنا.</p>
      </section>
    </div>;
  } else if (module === "products") {
    const [
      products,
      manufacturers,
      categories,
      fitments,
      productImages,
      { vehicles, brands, models },
    ] = await Promise.all([
      allRows<any>("products"),
      allRows<any>("manufacturers"),
      allRows<any>("categories"),
      allRows<any>("product_fitments"),
      allRows<any>("product_images", "id,product_id,path,alt,position"),
      vehicleCatalog(),
    ]);
    const categoryUrls = await categoryImageUrls(categories);
    const categoryImages = Object.fromEntries(
      categories.flatMap((category: any) => {
        const image = categoryImageFromSeo(category.seo);
        return image
          ? [
              [
                category.slug,
                { ...image, url: categoryUrls[category.slug]?.url },
              ],
            ]
          : [];
      }),
    );
    const exportYears = [
      ...new Set([
        ...vehicles.map((vehicle: any) => vehicle.year),
        ...products.flatMap((product: any) =>
          Object.entries(product.specs || {})
            .filter(([key]) => key.startsWith("car_years:"))
            .flatMap(([, value]) =>
              String(value)
                .split(",")
                .map((year) => Number(year)),
            ),
        ),
      ]),
    ]
      .filter((year) => Number.isInteger(year) && year >= 1950 && year <= 2100)
      .sort((a, b) => b - a);
    const selected = products.find((p) => p.id === id);
    const images = selected
      ? productImages
          .filter((image) => image.product_id === selected.id)
          .sort((a, b) => a.position - b.position)
      : [];
    const initialImages = await Promise.all(
      images.map(async (image) => {
        if (isRemoteImageUrl(image.path)) return { ...image, url: image.path };
        const { data, error } = await db.storage
          .from("catalog-images")
          .createSignedUrl(image.path, 600);
        if (error) throw error;
        return { ...image, url: data.signedUrl };
      }),
    );
    const firstImage = new Map<string, any>();
    const photoCounts = new Map<string, number>();
    for (const image of [...productImages].sort(
      (a, b) => a.position - b.position,
    )) {
      photoCounts.set(
        image.product_id,
        (photoCounts.get(image.product_id) ?? 0) + 1,
      );
      if (!firstImage.has(image.product_id))
        firstImage.set(image.product_id, image);
    }
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const signedPaths = [
      ...new Set(
        [...firstImage.entries()]
          .filter(([productId, image]) => {
            const product = productById.get(productId);
            return (
              !isRemoteImageUrl(image.path) &&
              !(product?.status === "published" && !product.demo)
            );
          })
          .map(([, image]) => image.path as string),
      ),
    ];
    const signedUrls = new Map<string, string>();
    for (let offset = 0; offset < signedPaths.length; offset += 100) {
      const { data, error } = await db.storage
        .from("catalog-images")
        .createSignedUrls(signedPaths.slice(offset, offset + 100), 600);
      if (error) break;
      for (const image of data ?? [])
        if (image.path && image.signedUrl && !image.error)
          signedUrls.set(image.path, image.signedUrl);
    }
    const productPictures = Object.fromEntries(
      [...firstImage.entries()].map(([productId, image]) => {
        const product = productById.get(productId);
        const url = isRemoteImageUrl(image.path)
          ? image.path
          : product?.status === "published" && !product.demo
            ? `/product-media/${image.id}`
            : signedUrls.get(image.path) || "";
        return [productId, { url, count: photoCounts.get(productId) ?? 0 }];
      }),
    );
    content =
      id && !selected ? (
        <section className="panel admin-empty">
          <h2>المنتج غير موجود</h2>
          <p>
            اختار منتج تاني من القائمة أو أضف منتج جديد.
          </p>
          <Link className="button secondary" href="/admin?module=products">
            رجوع للمنتجات
          </Link>
        </section>
      ) : (
        <AdminProducts
          products={products}
          images={productPictures}
          fitments={fitments}
          vehicles={vehicles}
          carBrands={brands}
          carModels={models}
          manufacturers={manufacturers.map((m) => m.name)}
          categories={categories}
          categoryImages={categoryImages}
          selectedId={selected?.id}
          initialView={
            view === "brands" || view === "categories" || view === "excel" || view === "edit"
              ? view
              : selected ? "edit" : "products"
          }
          initialTab={tab === "photos" || tab === "vehicles" ? tab : "details"}
          editor={
            <SimpleProductEditor
              key={id}
              manufacturers={manufacturers.map((m) => m.name)}
              categories={categories}
              vehicles={vehicles}
              brands={brands}
              models={models}
              selected={fitments
                .filter((f) => f.product_id === id)
                .map((f) => f.vehicle_config_id)}
              initial={selected ?? {}}
            />
          }
          photos={
            <ImageManager
              key={selected?.id}
              products={products}
              product={selected?.id ?? ""}
              initial={initialImages}
              fixedProduct
            />
          }
          excel={
            <Importer
              carBrands={brands.map((brand) => ({
                slug: brand.slug,
                name: brand.name,
              }))}
              carModels={models.map((model) => ({
                slug: model.slug,
                brand: model.brand,
                name: model.name,
              }))}
              itemBrands={manufacturers.map((brand) => brand.name)}
              years={exportYears}
            />
          }
        />
      );
  } else if (module === "customers") {
    content = <AdminCustomers actor={admin.id} id={id} q={q} page={page} />;
  } else if (module === "hero-slideshow") {
    const [{ data: rows, error }, { data: settings, error: settingsError }] =
      await Promise.all([
        db
          .from("hero_slides")
          .select("id,path,alt,enabled,position")
          .order("position")
          .order("id"),
        db
          .from("site_settings")
          .select("value")
          .eq("key", "hero_slideshow")
          .maybeSingle(),
      ]);
    if (error || settingsError) throw error || settingsError;
    const signed = rows.length
      ? await db.storage.from("catalog-images").createSignedUrls(
          rows.map((r) => r.path),
          600,
        )
      : null;
    const urls = new Map(
      (signed?.data ?? []).map((r) => [r.path, r.signedUrl ?? ""]),
    );
    content = (
      <HeroSlidesEditor
        initial={rows.map((r) => ({ ...r, url: urls.get(r.path) ?? "" }))}
        intervalSeconds={settings?.value?.intervalSeconds ?? 6}
        autoplay={settings?.value?.autoplay !== false}
      />
    );
  } else if (module === "branding") {
    const [{ vehicles, models, brands }, campaigns, media] = await Promise.all([
      vehicleCatalog(),
      allRows<any>("campaigns"),
      allRows<any>("site_media"),
    ]);
    const slots = [
      { slot: "hero", label: "صورة الواجهة الافتراضية" },
      { slot: "logo", label: "شعار المتجر" },
      ...brands.flatMap((b) => [
        { slot: `brand-${b.slug}-photo`, label: b.name + " · صورة" },
        { slot: `brand-${b.slug}-logo`, label: b.name + " · شعار" },
      ]),

      ...campaigns.map((c) => ({
        slot: "campaign-" + c.id,
        label: "حملة · " + (c.title.ar || c.title.en),
      })),
    ];
    const initial = Object.fromEntries(
      await Promise.all(
        media.map(async (row) => {
          const { data } = await db.storage
            .from("catalog-images")
            .createSignedUrl(row.path, 600);
          return [row.slot, { ...row, url: data?.signedUrl }];
        }),
      ),
    );
    content = (
      <div className="stack">
        <Link className="button secondary" href="/admin?module=hero-slideshow">
          صور الصفحة الرئيسية
        </Link>
        <Link className="button secondary" href="/admin?module=vehicles">صور السيارات والماركات</Link>
        <BrandingMedia slots={slots} initial={initial} />
      </div>
    );
  } else if (module === "recommendations") {
    const [products, relations] = await Promise.all([
      allRows<any>("products", "id,sku,name"),
      allRows<any>("product_relations"),
    ]);
    content = <RelationsEditor products={products} initial={relations} />;
  } else if (module === "campaigns") {
    const campaigns = await allRows<any>("campaigns");
    content = (
      <div className="two-col admin-campaigns-redesign" lang="ar" dir="rtl">
        <div className="panel stack">
          <Link className="button secondary" href="/admin?module=campaigns">
            إضافة حملة جديدة
          </Link>
          {campaigns.map((c) => (
            <Link key={c.id} href={"/admin?module=campaigns&id=" + c.id}>
              {c.title.ar || c.title.en} · {c.enabled ? "مفعّلة" : "متوقفة"}
            </Link>
          ))}
          <p>
            الحملات المفعّلة بس هي اللي بتظهر في الصفحة الرئيسية خلال فترة عرضها
            المحددة بتوقيت UTC.
          </p>
        </div>
        <MerchantForm
          key={id}
          title="تعديل الحملة"
          action="admin-campaign"
          initial={
            campaigns.find((c) => c.id === id) ?? {
              id: crypto.randomUUID(),
              title: { ar: "", en: "" },
              body: { ar: "", en: "" },
              href: null,
              image: null,
              starts_at: new Date().toISOString(),
              ends_at: new Date(Date.now() + 86400000 * 7).toISOString(),
              enabled: false,
            }
          }
          fields={[
            ...["ar", "en"].flatMap((lang) => [
              {
                path: "title." + lang,
                label: "عنوان الحملة · " + (lang === "ar" ? "عربي" : "إنجليزي"),
                required: true,
              },
              {
                path: "body." + lang,
                label: "وصف الحملة · " + (lang === "ar" ? "عربي" : "إنجليزي"),
                type: "textarea" as const,
              },
            ]),
            {
              path: "href",
              label: "رابط داخلي (مثال: /ar/offers)",
              nullable: true,
            },
            {
              path: "image",
              label: "مسار صورة الحملة (/images/…)",
              nullable: true,
            },
            {
              path: "starts_at",
              label: "تاريخ بداية الحملة (UTC)",
              type: "datetime-local",
              required: true,
            },
            {
              path: "ends_at",
              label: "تاريخ نهاية الحملة (UTC)",
              type: "datetime-local",
              required: true,
            },
            { path: "enabled", label: "تفعيل الحملة", type: "checkbox" },
          ]}
        />
      </div>
    );
  } else if (module === "shipping") {
    const [areas, { data: shippingSettings }] = await Promise.all([
      allRows<any>("shipping_areas"),
      db
        .from("site_settings")
        .select("value")
        .eq("key", "shipping")
        .maybeSingle(),
    ]);
    const selected = areas.find((a) => a.id === id);
    const governorate = selected?.governorate ?? "Cairo";
    const rates =
      selected && !selected.id.startsWith("eg-")
        ? [selected]
        : areas.filter(
            (a) => a.governorate === governorate && a.id.startsWith("eg-"),
          );
    content = (
      <div className="two-col">
        <section className="panel stack">
          <h2>المحافظات</h2>
          <p>عادي: 2–5 أيام عمل · سريع: خلال 48 ساعة.</p>
          {governorates.map((g) => {
            const options = areas.filter(
              (a) => a.governorate === g.en && a.id.startsWith("eg-"),
            );
            return (
              <Link
                key={g.code}
                href={`/admin?module=shipping&id=eg-${g.code}-standard`}
                aria-current={governorate === g.en ? "page" : undefined}
              >
                {g.ar}
                <br />
                {options
                  .map(
                    (a) =>
                      `${a.service_type === "express" ? "سريع" : "عادي"}: ${a.amount == null ? "غير محدد" : money(a.amount, "ar")} (${a.enabled ? "مفعّل" : "متوقف"})`,
                  )
                  .join(" / ")}
              </Link>
            );
          })}
          <details>
            <summary>مناطق توصيل مخصصة</summary>
            {areas
              .filter((a) => !a.id.startsWith("eg-"))
              .map((a) => (
                <p key={a.id}>
                  <Link href={`/admin?module=shipping&id=${a.id}`}>
                    {a.governorate} / {a.name}
                  </Link>
                </p>
              ))}
          </details>
          <FreeShippingEditor
            amount={shippingSettings?.value?.free_shipping_threshold ?? null}
          />
        </section>
        <div className="stack">
          {rates.map((rate) => (
            <ShippingRateEditor key={rate.id} initial={rate} />
          ))}
          {!rates.length && (
            <p className="panel">
              لا توجد أسعار معدّة للمحافظة.
            </p>
          )}
        </div>
      </div>
    );
  } else if (module === "cms") {
    const { data, error } = await db
      .from("cms_pages")
      .select("*")
      .order("slug");
    if (error) throw error;
    content = (
      <div className="two-col">
        <div className="panel stack">
          <Link className="button secondary" href="/admin?module=cms">
            إضافة صفحة
          </Link>
          {data?.map((p) => (
            <Link key={p.slug} href={`/admin?module=cms&id=${p.slug}`}>
              {p.title?.ar || p.slug} · {p.published ? "منشورة" : "مسودة"}
            </Link>
          ))}
          <details><summary>قبل نشر السياسة</summary><p>راجع مدد التوصيل وبيانات التواصل وتغطية المورد قبل اعتماد الشحن أو الاسترجاع أو الضمان.</p></details>
        </div>
        <MerchantForm
          key={id}
          title="تعديل الصفحة"
          action="admin-cms"
          fields={[
            {
              path: "slug",
              label:
                "مسار الصفحة (about / faq / guides/article / policies/returns)",
              required: true,
            },
            ...["ar", "en"].flatMap((lang) => [
              {
                path: "title." + lang,
                label: "العنوان · " + (lang === "ar" ? "عربي" : "English"),
                required: true,
              },
              {
                path: "body." + lang,
                label: "المحتوى · " + (lang === "ar" ? "عربي" : "English"),
                type: "textarea" as const,
              },
              { path: "seo.title." + lang, label: "عنوان البحث · " + lang },
              {
                path: "seo.description." + lang,
                label: "وصف البحث · " + lang,
                type: "textarea" as const,
              },
            ]),
            {
              path: "published",
              label: "منشورة (بعد الاعتماد)",
              type: "checkbox",
            },
          ]}
          initial={
            data?.find((p) => p.slug === id) ?? {
              slug: id ?? "",
              title: { en: "", ar: "" },
              body: { en: "", ar: "" },
              published: false,
            }
          }
        />
      </div>
    );
  } else if (module === "abandoned-carts") {
    content = <AdminAbandonedCarts page={Math.max(1,Math.min(10000,Math.floor(Number(page)||1)))}/>;
  } else if (module === "orders") {
    const allowedOrderStatuses = [
      "pending_confirmation",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
    ];
    const orderPageSize = 25;
    const requestedPage = Number(page ?? "1");
    const orderPage =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? Math.min(requestedPage, 10000)
        : 1;
    // Only allow ordinary search characters in the PostgREST OR expression.
    // Reject filter syntax rather than interpolate user-supplied operators.
    const { term: orderSearch, valid: safeOrderSearch } = orderSearchTerm(q);
    let orderQuery = db
      .from("orders")
      .select(
        "id,order_number,customer,status,payment_status,payment_method,total,subtotal,discount,shipping_amount,shipping,carrier,tracking_number,staff_notes,demo,created_at,order_items(product_id,vehicle_config_id,snapshot,quantity)",
        { count: id ? undefined : "exact" },
      );
    if (!id && status === "active") orderQuery = orderQuery.in("status",["confirmed","processing","shipped"]);
    else if (!id && status && allowedOrderStatuses.includes(status))
      orderQuery = orderQuery.eq("status", status);
    const allowedPaymentStatuses = [
      "unpaid",
      "pending",
      "paid",
      "failed",
      "refunded",
      "partially_refunded",
    ];
    if (!id && payment && allowedPaymentStatuses.includes(payment))
      orderQuery = orderQuery.eq("payment_status", payment);
    if (!id && orderSearch && safeOrderSearch) {
      const term = orderSearch.replaceAll("%", "").replaceAll("_", "");
      orderQuery = orderQuery.or(
        `order_number.ilike.%${term}%,customer->>name.ilike.%${term}%,customer->>phone.ilike.%${term}%`,
      );
    }
    if (id) orderQuery = orderQuery.eq("id",id);
    // Invalid filter syntax must never silently return the entire order list.
    const {
      data,
      error,
      count: orderCount,
    } = !id && orderSearch && !safeOrderSearch
      ? { data: [], error: null, count: 0 }
      : await orderQuery
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(
            id ? 0 : (orderPage - 1) * orderPageSize,
            id ? 0 : orderPage * orderPageSize - 1,
          );
    if (error) throw error;
    const orderIds = data?.map((o) => o.id) ?? [];
    // Resolve current product photos and the exact vehicle selected at checkout.
    const orderItems = (data ?? []).flatMap((order) => order.order_items ?? []);
    const productIds = [
      ...new Set(
        orderItems
          .map((item) => item.product_id)
          .filter(
            (value): value is string => typeof value === "string" && !!value,
          ),
      ),
    ];
    const vehicleIds = [
      ...new Set(
        orderItems
          .map((item) => item.vehicle_config_id)
          .filter(
            (value): value is string => typeof value === "string" && !!value,
          ),
      ),
    ];
    const { data: orderPhotos, error: orderPhotosError } = productIds.length
      ? await db
          .from("product_images")
          .select("id,product_id,path,position")
          .in("product_id", productIds)
          .order("position")
      : { data: [], error: null };
    if (orderPhotosError) throw orderPhotosError;
    const orderPhotoMap = new Map<string, string>();
    for (const photo of orderPhotos ?? []) {
      if (!orderPhotoMap.has(photo.product_id))
        orderPhotoMap.set(
          photo.product_id,
          isRemoteImageUrl(photo.path)
            ? photo.path
            : `/product-media/${photo.id}`,
        );
    }
    // An order may have no buyer-selected vehicle_config_id. In that case
    // show the product's registered compatibility, clearly labeled as such,
    // never as a car chosen by the buyer.
    const { data: orderProductRows, error: orderProductError } = productIds.length
      ? await db.from("products").select("id,specs").in("id", productIds)
      : { data: [], error: null };
    if (orderProductError) throw orderProductError;
    const productApplications = new Map(
      (orderProductRows ?? []).map((p) => [
        p.id,
        readApplications(p.specs ?? {}),
      ]),
    );
    // Older products may use explicit product_fitments rather than specs.
    const { data: legacyFitments, error: legacyFitmentsError } = productIds.length
      ? await db.from("product_fitments")
          .select("product_id,vehicle_config_id")
          .in("product_id", productIds)
      : { data: [], error: null };
    if (legacyFitmentsError) throw legacyFitmentsError;
    const hasApplications = [...productApplications.values()].some((apps) => apps.length > 0);
    const catalog = vehicleIds.length || hasApplications || !!legacyFitments?.length
      ? await vehicleCatalog() : null;
    const orderCompatibilityMap = new Map<string, string[]>();
    for (const [productId, apps] of productApplications) {
      const descriptions = apps.flatMap((app) => {
        const model = catalog?.models.find((m) => m.id === app.model_id);
        if (!model) return [];
        const brand = catalog?.brands.find((b) => b.slug === model.brand);
        const makeLabel = brand?.ar || brand?.name || model.brand;
        const modelLabel = model.name?.ar || model.name?.en || model.slug;
        const years = app.years.length
          ? [...new Set(app.years)].sort((a, b) => a - b).join("، ")
          : "كل السنين";
        return [`${makeLabel} · ${modelLabel} · ${years}`];
      });
      orderCompatibilityMap.set(productId, descriptions);
    }
    for (const fitment of legacyFitments ?? []) {
      const config = catalog?.vehicles.find((v) => v.id === fitment.vehicle_config_id);
      if (!config) continue;
      const brand = catalog?.brands.find((b) => b.slug === config.brand);
      const model = catalog?.models.find((m) => m.brand === config.brand && m.slug === config.model);
      const label = `${brand?.ar || brand?.name || config.brand} · ${model?.name?.ar || model?.name?.en || config.model} · ${config.year}`;
      const known = orderCompatibilityMap.get(fitment.product_id) ?? [];
      if (!known.includes(label)) orderCompatibilityMap.set(fitment.product_id, [...known, label]);
    }
    const orderVehicleMap = new Map<
      string,
      { brand: string; model: string; year: number }
    >();
    for (const vehicleId of vehicleIds) {
      const vehicle = catalog?.vehicles.find((v) => v.id === vehicleId);
      if (!vehicle) continue;
      const brand = catalog?.brands.find((b) => b.slug === vehicle.brand);
      const model = catalog?.models.find(
        (m) => m.slug === vehicle.model && m.brand === vehicle.brand,
      );
      orderVehicleMap.set(vehicleId, {
        brand: brand?.ar || brand?.name || vehicle.brand,
        model: model?.name?.ar || model?.name?.en || vehicle.model,
        year: vehicle.year,
      });
    }
    const { data: transfers, error: transferError } = orderIds.length
      ? await db
          .from("manual_transfers")
          .select(
            "id,order_id,method,reference,amount,status,proof_path,created_at",
          )
          .in("order_id", orderIds)
          .order("created_at", { ascending: false })
      : { data: [], error: null };
    if (transferError) throw transferError;
    const { data: statusHistory, error: statusHistoryError } = id
      ? await db
          .from("order_status_events")
          .select("id,order_id,status,created_at,note")
          .eq("order_id", id)
          .order("created_at", { ascending: false })
          .limit(50)
      : { data: [], error: null };
    if (statusHistoryError) throw statusHistoryError;
    const feedbackRows = !id ? await recentOrderFeedback(nativeEnv().DB) : undefined;
    content = (
      <div className="stack">

        {!data?.length && (
          <section className="panel admin-empty">
            <h2>
              {id
                ? "الطلب غير موجود"
                : orderPage > 1 &&
                    (orderCount ?? 0) <= (orderPage - 1) * orderPageSize
                  ? "رقم الصفحة خارج نطاق النتائج"
                  : "لا توجد طلبات حتى الآن"}
            </h2>
            <p>
              {id
                ? "لم يتم العثور على الطلب. ارجع إلى قائمة الطلبات للمتابعة."
                : orderPage > 1 &&
                    (orderCount ?? 0) <= (orderPage - 1) * orderPageSize
                  ? "الصفحة المطلوبة مش موجودة ضمن النتائج الحالية. ارجع لأول صفحة."
                  : "هنا هتظهر طلبات العملاء الجديدة وتفاصيل الدفع والتوصيل."}
            </p>
            {id && (
              <Link className="button secondary" href="/admin?module=orders">
                عرض كل الطلبات
              </Link>
            )}
          </section>
        )}
        {!id && (
          <section className="panel admin-orders-list" lang="ar" dir="rtl">
            <div className="admin-orders-list-head">
              <div>
                <h2>{status === "pending_confirmation" ? "بانتظار التأكيد" : status === "active" ? "قيد التنفيذ" : "كل الطلبات"}</h2>
              </div>
              <strong>{orderCount ?? 0} طلب في النتائج</strong>
            </div>
            <nav className="admin-order-views" aria-label="عرض الطلبات">
              {[["","الكل"],["pending_confirmation","بانتظار التأكيد"],["active","قيد التنفيذ"],["delivered","تم التسليم"],["cancelled","ملغي"]].map(([value,label]) => {
                const params = new URLSearchParams({module:"orders"});
                if(value) params.set("status",value);
                if(q) params.set("q",q);
                if(payment) params.set("payment",payment);
                return <Link key={value} href={"/admin?"+params.toString()} aria-current={(status??"")===value?"page":undefined}>{label}</Link>;
              })}
            </nav>
            <form method="get" action="/admin" className="admin-orders-filters">
              <input type="hidden" name="module" value="orders" />
              <label>
                بحث
                <input
                  type="search"
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="رقم الطلب أو اسم العميل أو الهاتف"
                />
              </label>
              <label>
                حالة الطلب
                <select name="status" defaultValue={status ?? ""}>
                  <option value="">كل الحالات</option>
                  <option value="active">قيد التنفيذ</option>
                  {allowedOrderStatuses.map((v) => (
                    <option key={v} value={v}>
                      {humanStatus(v, orderStatusLabels)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                حالة الدفع
                <select name="payment" defaultValue={payment ?? ""}>
                  <option value="">كل المدفوعات</option>
                  {allowedPaymentStatuses.map((v) => (
                    <option key={v} value={v}>
                      {humanStatus(v, paymentStatusLabels)}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">بحث</button>
            </form>
            <AdminOrdersTable
              orders={(data ?? []) as any}
              photos={Object.fromEntries(orderPhotoMap)}
              vehicles={Object.fromEntries(orderVehicleMap)}
              compatibilities={Object.fromEntries(orderCompatibilityMap)}
              transfers={(transfers ?? []) as any}
            />
            {!safeOrderSearch && orderSearch && (
              <p role="alert">
                البحث يحتوي على رموز غير مدعومة. استخدم حروفًا أو أرقامًا فقط.
              </p>
            )}
            {(orderCount ?? 0) > orderPageSize && (
              <nav
                aria-label="صفحات الطلبات"
                className="admin-orders-pagination"
              >
                {orderPage > 1 && (
                  <Link
                    className="button secondary"
                    href={`/admin?${new URLSearchParams({ module: "orders", ...(status ? { status } : {}), ...(payment ? { payment } : {}), ...(q ? { q } : {}), page: String(orderPage - 1) })}`}
                  >
                    الصفحة السابقة
                  </Link>
                )}
                <span>
                  صفحة {orderPage} من{" "}
                  {Math.ceil((orderCount ?? 0) / orderPageSize)}
                </span>
                {orderPage * orderPageSize < (orderCount ?? 0) && (
                  <Link
                    className="button secondary"
                    href={`/admin?${new URLSearchParams({ module: "orders", ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(orderPage + 1), ...(payment ? { payment } : {}) })}`}
                  >
                    الصفحة التالية
                  </Link>
                )}
              </nav>
            )}
          </section>
        )}
        {feedbackRows && <details className="panel admin-disclosure" dir="rtl" lang="ar"><summary>تقييمات العملاء · {feedbackRows.length}</summary>{!feedbackRows.length ? <p className="muted">لا توجد تقييمات حتى الآن.</p> : <ul className="stack">{feedbackRows.map(row => <li key={row.order_id}><Link href={`/admin?module=orders&id=${encodeURIComponent(row.order_id)}`}>{row.order_number}</Link> · <strong>{row.rating}/5</strong>{row.comment && <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{row.comment}</p>}</li>)}</ul>}</details>}
        {id &&
          data?.map((o) => (
            <article
              key={o.id}
              className="panel admin-order-detail"
              lang="ar"
              dir="rtl"
            >
              <div className="admin-order-detail-header">
                <div>
                  <Link
                    href="/admin?module=orders"
                    className="admin-order-back"
                  >
                    ← كل الطلبات
                  </Link>
                  <h2>تفاصيل الطلب #{o.order_number}</h2>
                  <time dateTime={o.created_at}>
                    {new Intl.DateTimeFormat("ar-EG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Africa/Cairo",
                    }).format(new Date(o.created_at))}{" "}
                    · بتوقيت القاهرة
                  </time>
                </div>
                <span className="admin-order-status">
                  {humanStatus(o.status, orderStatusLabels)}
                </span>
              </div>
              <div className="admin-order-detail-grid">
                <div className="admin-order-detail-main">
                  <section className="admin-order-detail-card">
                    <h3>بيانات العميل</h3>
                    <p>
                      <strong>الاسم:</strong> {o.customer.name}
                    </p>
                    <p>
                      <strong>الهاتف:</strong>{" "}
                      <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>
                    </p>
                    <p>
                      <strong>العنوان:</strong> {o.customer.address}
                    </p>
                    {o.customer.delivery_notes && (
                      <p>
                        <strong>ملاحظات التوصيل:</strong>{" "}
                        {o.customer.delivery_notes}
                      </p>
                    )}
                  </section>
                  <section className="admin-order-detail-card">
                    <h3>المنتجات المطلوبة</h3>
                    {o.order_items?.map((item: any, i: number) => (
                      <div className="admin-order-item" key={i}>
                        <div className="admin-order-item-photo">
                          {/* Use a CSS fallback so missing and broken URLs do not leave an empty cell. */}
                          <span aria-hidden="true">📦</span>
                          {item.product_id &&
                            orderPhotoMap.get(item.product_id) && (
                              <img
                                src={orderPhotoMap.get(item.product_id)}
                                alt={
                                  item.snapshot.name?.ar ||
                                  item.snapshot.name?.en ||
                                  "صورة المنتج"
                                }
                                loading="lazy"
                              />
                            )}
                        </div>
                        <div className="admin-order-item-info">
                          <strong>
                            {item.snapshot.name?.ar ||
                              item.snapshot.name?.en ||
                              "منتج"}
                          </strong>
                          <small>{item.snapshot.sku}</small>
                          {(() => {
                            const vehicle = orderVehicleMap.get(
                              item.vehicle_config_id,
                            );
                            return vehicle ? (
                              <small className="admin-order-vehicle">
                                ماركة: {vehicle.brand} · موديل: {vehicle.model}{" "}
                                · سنة: {vehicle.year}
                              </small>
                            ) : (orderCompatibilityMap.get(item.product_id) ?? []).length ? (
                              <small className="admin-order-vehicle">
                                توافق القطعة (لم يحدد العميل عربية):{" "}
                                {(orderCompatibilityMap.get(item.product_id) ?? []).slice(0, 2).join(" | ")}
                                {(orderCompatibilityMap.get(item.product_id) ?? []).length > 2
                                  ? ` · +${(orderCompatibilityMap.get(item.product_id) ?? []).length - 2} موديلات أخرى`
                                  : ""}
                              </small>
                            ) : (
                              <small className="admin-order-vehicle">
                                العربية غير محددة بالطلب ولا يوجد توافق مسجل للقطعة
                              </small>
                            );
                          })()}
                        </div>
                        <span>الكمية: {item.quantity}</span>
                        <strong>
                          {money(
                            (item.snapshot.price ?? 0) * item.quantity,
                            "ar",
                          )}
                        </strong>
                      </div>
                    ))}
                  </section>
                  <section className="admin-order-detail-card">
                    <h3>الشحن والتوصيل</h3>
                    <p>
                      <strong>نوع الشحن:</strong>{" "}
                      {o.shipping.service_type || o.shipping.name || "غير محدد"}
                    </p>
                    <p>
                      <strong>المنطقة:</strong> {o.shipping.governorate} /{" "}
                      {o.shipping.name}
                    </p>
                    <p>
                      <strong>تكلفة التوصيل:</strong>{" "}
                      {money(o.shipping_amount, "ar")}
                    </p>
                    <p>
                      <strong>شركة الشحن:</strong> {o.carrier || "لم تحدد بعد"}
                    </p>
                    <p>
                      <strong>رقم التتبع:</strong>{" "}
                      {o.tracking_number || "لم يحدد بعد"}
                    </p>
                  </section>
                </div>
                <div className="admin-order-detail-side">
                  <section className="admin-order-detail-card">
                    <h3>ملخص الدفع</h3>
                    <p>
                      <strong>الحالة:</strong>{" "}
                      {humanStatus(o.payment_status, paymentStatusLabels)}
                    </p>
                    <p>
                      <strong>الطريقة:</strong>{" "}
                      {o.payment_method || "غير محددة"}
                    </p>
                    <p>
                      <strong>قيمة المنتجات:</strong> {money(o.subtotal, "ar")}
                    </p>
                    <p>
                      <strong>الخصم:</strong> {money(o.discount, "ar")}
                    </p>
                    <p>
                      <strong>الشحن:</strong> {money(o.shipping_amount, "ar")}
                    </p>
                    <div className="admin-order-grand-total">
                      <strong>الإجمالي</strong>
                      <strong>{money(o.total, "ar")}</strong>
                    </div>
                  </section>
                  {o.payment_method === "card" &&
                    o.payment_status !== "paid" && (
                      <section className="admin-order-detail-card">
                        <h3>مراجعة الدفع بالبطاقة</h3>
                        <p>
                          اعتمد الدفع يدويًا فقط بعد التأكد من وصول المبلغ في
                          لوحة مزود الدفع. سيتم تسجيل العملية ومرجعها في سجل
                          المراجعة.
                        </p>
                        <ApiForm
                          action="admin-payment-reconcile"
                          extra={{ id: o.id }}
                          label="اعتماد الدفع بعد التحقق"
                        >
                          <label>
                            مرجع عملية الدفع
                            <input
                              name="reference"
                              required
                              minLength={6}
                              maxLength={160}
                            />
                          </label>
                          <label>
                            دليل وصول المبلغ وسبب الاعتماد
                            <textarea
                              name="note"
                              required
                              minLength={12}
                              maxLength={1000}
                            />
                          </label>
                        </ApiForm>
                      </section>
                    )}
                  <section className="admin-order-detail-card">
                    <h3>التحويلات ومراجعة الدفع</h3>
                    {transfers
                      ?.filter((transfer) => transfer.order_id === o.id)
                      .map((transfer) => (
                        <div key={transfer.id} className="notice stack">
                          <p>
                            تحويل: {transfer.method} · {transfer.status} ·{" "}
                            {money(transfer.amount, "en")}
                            {transfer.reference
                              ? ` · ${transfer.reference}`
                              : ""}
                          </p>
                          {transfer.proof_path && (
                            <a
                              href={`/api/payment-proof?id=${transfer.id}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              عرض الإيصال ↗
                            </a>
                          )}
                          {transfer.status === "pending" && (
                            <div className="two-col">
                              <ApiForm
                                action="admin-verify-transfer"
                                extra={{ id: transfer.id, status: "verified" }}
                                label="تأكيد الدفع"
                              />
                              <ApiForm
                                action="admin-verify-transfer"
                                extra={{ id: transfer.id, status: "rejected" }}
                                label="رفض الدفع"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                  </section>
                  <details className="admin-order-detail-card admin-disclosure">
                    <summary>سجل حالات الطلب</summary>
                    {statusHistory?.length ? (
                      <ol className="admin-order-timeline">
                        {statusHistory.map((event) => (
                          <li key={event.id}>
                            <strong>
                              {humanStatus(event.status, orderStatusLabels)}
                            </strong>
                            <time dateTime={event.created_at}>
                              {new Intl.DateTimeFormat("ar-EG", {
                                dateStyle: "medium",
                                timeStyle: "short",
                                timeZone: "Africa/Cairo",
                              }).format(new Date(event.created_at))}
                            </time>
                            {event.note && <p>{event.note}</p>}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>لا توجد تغييرات مسجلة لحالة الطلب حتى الآن.</p>
                    )}
                  </details>
                  <section className="admin-order-detail-card">
                    <h3>تحديث الطلب والشحن</h3>
                    <ApiForm
                      action="admin-order"
                      extra={{ id: o.id }}
                      label="حفظ الطلب"
                    >
                      <label>
                        شركة الشحن
                        <input
                          name="carrier"
                          maxLength={100}
                          defaultValue={o.carrier ?? ""}
                        />
                      </label>
                      <label>
                        رقم التتبع
                        <input
                          name="tracking_number"
                          maxLength={150}
                          defaultValue={o.tracking_number ?? ""}
                        />
                      </label>
                      <label>
                        ملاحظات داخلية
                        <textarea
                          name="staff_notes"
                          maxLength={5000}
                          defaultValue={o.staff_notes ?? ""}
                        />
                      </label>
                      <label>
                        حالة الطلب
                        <select name="status" defaultValue={o.status}>
                          {[
                            o.status,
                            ...(allowedNextOrderStatuses[o.status] ?? []),
                          ].map((s) => (
                            <option key={s} value={s}>
                              {humanStatus(s, orderStatusLabels)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </ApiForm>
                  </section>
                  {o.status === "delivered" &&
                    o.payment_status !== "paid" &&
                    (o.payment_method ?? "cod") === "cod" && (
                      <ApiForm
                        action="admin-collect-cod"
                        extra={{ id: o.id }}
                        label="تأكيد التحصيل"
                      />
                    )}
                </div>
              </div>
            </article>
          ))}
      </div>
    );
  } else if (module === "messages") {
    const messageStatuses = ["new", "read", "replied", "closed"];
    const selectedMessageStatus =
      !id && status && messageStatuses.includes(status) ? status : "";
    const messagePageSize = 25;
    const requestedMessagePage = Number(page ?? "1");
    const messagePage =
      Number.isSafeInteger(requestedMessagePage) && requestedMessagePage > 0
        ? Math.min(requestedMessagePage, 10000)
        : 1;
    let messageQuery = db
      .from("contact_messages")
      .select("*", { count: id ? undefined : "exact" });
    if (id) messageQuery = messageQuery.eq("id",id);
    const {
      data,
      error,
      count: messageCount,
    } = await (
      selectedMessageStatus
        ? messageQuery.eq("status", selectedMessageStatus)
        : messageQuery
    )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(
        id ? 0 : (messagePage - 1) * messagePageSize,
        id ? 0 : messagePage * messagePageSize - 1,
      );
    if (error) throw error;
    content = (
      <div className="stack admin-customer-inbox" lang="ar" dir="rtl">
        {!id && (
          <form className="panel filters" method="get">
            <input type="hidden" name="module" value="messages" />
            <label>
              الحالة
              <select name="status" defaultValue={selectedMessageStatus}>
                <option value="">كل الرسائل</option>
                {messageStatuses.map((s) => (
                  <option key={s} value={s}>
                    {
                      (
                        {
                          new: "جديدة",
                          read: "مقروءة",
                          replied: "تم الرد",
                          closed: "مغلقة",
                        } as Record<string, string>
                      )[s]
                    }
                  </option>
                ))}
              </select>
            </label>
            <button className="button">بحث</button>
          </form>
        )}
        {!data?.length && (
          <section className="panel admin-empty">
            <h2>
              {id
                ? "الرسالة مش موجودة"
                : messagePage > 1 &&
                    (messageCount ?? 0) <= (messagePage - 1) * messagePageSize
                  ? "رقم الصفحة خارج نطاق النتائج"
                  : selectedMessageStatus
                    ? "مفيش رسائل بالحالة دي"
                    : "مفيش رسائل لسه"}
            </h2>
            <p>هنا هتظهر رسائل العملاء اللي بعتوها من الموقع.</p>
            {id && (
              <Link className="button secondary" href="/admin?module=messages">
                عرض كل الرسائل
              </Link>
            )}
          </section>
        )}
        {!id && !!data?.length && <div className="panel admin-inbox-list">{data.map(m=><Link key={m.id} href={`/admin?module=messages&id=${encodeURIComponent(m.id)}`} className="admin-inbox-row"><span><strong>{m.name}</strong><small>{m.phone || m.email}</small></span><span className="admin-inbox-snippet">{m.body}</span><span className="admin-state-pill">{({new:"جديدة",read:"مقروءة",replied:"تم الرد",closed:"مغلقة"} as Record<string,string>)[m.status]??m.status}</span><span>عرض ←</span></Link>)}</div>}
        {id && <Link className="admin-back-link" href="/admin?module=messages">← كل الرسائل</Link>}
        {id && data?.map((m) => (
          <article key={m.id} className="panel stack">
            <div>
              <h2>{m.name}</h2>
              <p>
                <time dateTime={m.created_at}>
                  {new Intl.DateTimeFormat("ar-EG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Africa/Cairo",
                  }).format(new Date(m.created_at))}
                </time>{" "}
                · بتوقيت القاهرة ·{" "}
                {(
                  {
                    new: "جديدة",
                    read: "مقروءة",
                    replied: "تم الرد",
                    closed: "مغلقة",
                  } as Record<string, string>
                )[m.status] ?? m.status}
              </p>
            </div>
            <p>
              <a href={`tel:${m.phone}`}>{m.phone}</a>
              {" · "}
              <a href={`mailto:${m.email}`}>{m.email}</a>
            </p>
            <p className="prose">{m.body}</p>
            <ApiForm
              action="admin-message"
              extra={{ id: m.id }}
              label="حفظ حالة الرسالة"
            >
              <label>
                حالة الرسالة
                <select name="status" defaultValue={m.status}>
                  {["new", "read", "replied", "closed"].map((s) => (
                    <option key={s} value={s}>
                      {(
                        {
                          new: "جديدة",
                          read: "مقروءة",
                          replied: "تم الرد",
                          closed: "مغلقة",
                          pending: "قيد المراجعة",
                          quoted: "تم عرض السعر",
                          resolved: "تم الحل",
                        } as Record<string, string>
                      )[s] ?? s}
                    </option>
                  ))}
                </select>
              </label>
            </ApiForm>
          </article>
        ))}
        {!id && (messageCount ?? 0) > messagePageSize && (
          <nav aria-label="صفحات الرسائل" className="admin-orders-pagination">
            {messagePage > 1 && (
              <Link
                className="button secondary"
                href={`/admin?${new URLSearchParams({ module: "messages", ...(selectedMessageStatus ? { status: selectedMessageStatus } : {}), page: String(messagePage - 1) })}`}
              >
                الصفحة السابقة
              </Link>
            )}
            <span>
              صفحة {messagePage} من{" "}
              {Math.ceil((messageCount ?? 0) / messagePageSize)} ·{" "}
              {messageCount ?? 0} سجل
            </span>
            {messagePage * messagePageSize < (messageCount ?? 0) && (
              <Link
                className="button secondary"
                href={`/admin?${new URLSearchParams({ module: "messages", ...(selectedMessageStatus ? { status: selectedMessageStatus } : {}), page: String(messagePage + 1) })}`}
              >
                الصفحة التالية
              </Link>
            )}
          </nav>
        )}
      </div>
    );
  } else if (module === "inquiries") {
    const inquiryStatuses = ["pending", "quoted", "resolved", "closed"];
    const selectedInquiryStatus =
      !id && status && inquiryStatuses.includes(status) ? status : "";
    const inquiryPageSize = 25;
    const requestedInquiryPage = Number(page ?? "1");
    const inquiryPage =
      Number.isSafeInteger(requestedInquiryPage) && requestedInquiryPage > 0
        ? Math.min(requestedInquiryPage, 10000)
        : 1;
    let inquiryQuery = db
      .from("part_requests")
      .select("*", { count: id ? undefined : "exact" });
    if (id) inquiryQuery = inquiryQuery.eq("id",id);
    const {
      data,
      error,
      count: inquiryCount,
    } = await (
      selectedInquiryStatus
        ? inquiryQuery.eq("status", selectedInquiryStatus)
        : inquiryQuery
    )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(
        id ? 0 : (inquiryPage - 1) * inquiryPageSize,
        id ? 0 : inquiryPage * inquiryPageSize - 1,
      );
    if (error) throw error;
    content = (
      <div className="stack admin-customer-inbox" lang="ar" dir="rtl">
        {!id && (
          <form className="panel filters" method="get">
            <input type="hidden" name="module" value="inquiries" />
            <label>
              الحالة
              <select name="status" defaultValue={selectedInquiryStatus}>
                <option value="">كل الطلبات</option>
                {inquiryStatuses.map((s) => (
                  <option key={s} value={s}>
                    {
                      (
                        {
                          pending: "قيد المراجعة",
                          quoted: "تم عرض السعر",
                          resolved: "تم الحل",
                          closed: "مغلق",
                        } as Record<string, string>
                      )[s]
                    }
                  </option>
                ))}
              </select>
            </label>
            <button className="button">بحث</button>
          </form>
        )}
        {!data?.length && (
          <section className="panel admin-empty">
            <h2>
              {id
                ? "الطلب مش موجود"
                : inquiryPage > 1 &&
                    (inquiryCount ?? 0) <= (inquiryPage - 1) * inquiryPageSize
                  ? "رقم الصفحة خارج نطاق النتائج"
                  : selectedInquiryStatus
                    ? "مفيش طلبات بالحالة دي"
                    : "مفيش طلبات استفسار لسه"}
            </h2>
            <p>هنا هتظهر طلبات التواصل والاستفسارات عن قطع الغيار.</p>
            {id && (
              <Link className="button secondary" href="/admin?module=inquiries">
                عرض كل الطلبات
              </Link>
            )}
          </section>
        )}
        {!id && !!data?.length && <div className="panel admin-inbox-list">{data.map(r=><Link key={r.id} href={`/admin?module=inquiries&id=${encodeURIComponent(r.id)}`} className="admin-inbox-row"><span><strong>{r.contact}</strong><small>{r.vehicle_details?.request_type === "contact"?"طلب تواصل":"طلب قطعة"}</small></span><span className="admin-inbox-snippet">{r.description}</span><span className="admin-state-pill">{({pending:"قيد المراجعة",quoted:"تم عرض السعر",resolved:"تم الحل",closed:"مغلق"} as Record<string,string>)[r.status]??r.status}</span><span>عرض ←</span></Link>)}</div>}
        {id && <Link className="admin-back-link" href="/admin?module=inquiries">← كل الاستفسارات</Link>}
        {id && data?.map((r) => (
          <article key={r.id} className="panel">
            <h2>{r.contact}</h2>
            <p>
              <time dateTime={r.created_at}>
                {new Intl.DateTimeFormat("ar-EG", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Africa/Cairo",
                }).format(new Date(r.created_at))}
              </time>{" "}
              · بتوقيت القاهرة
            </p>
            <p>{r.description}</p>
            <p>
              {r.vehicle_details?.request_type === "contact"
                ? `طلب تواصل · ${r.vehicle_details.topic}`
                : (r.vehicle_config_id ??
                  Object.values(r.vehicle_details ?? {}).join(" · "))}
            </p>
            {!r.vehicle_config_id &&
              r.vehicle_details?.request_type !== "contact" && (
                <p className="notice">
                  العميل كتب بيانات العربية بنفسه؛ لازم نراجع التوافق يدويًا قبل
                  تأكيد القطعة.
                </p>
              )}
            {r.image_path && (
              <a
                href={`/api/inquiry-image?id=${r.id}`}
                target="_blank"
                rel="noreferrer"
              >
                عرض صورة الطلب الخاصة ↗
              </a>
            )}
            <ApiForm
              action="admin-inquiry"
              extra={{ id: r.id }}
              label="حفظ بيانات الطلب"
            >
              <label>
                السعر المعروض · جنيه مصري
                <input
                  name="quoted_amount_egp"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={
                    r.quoted_amount == null ? "" : r.quoted_amount / 100
                  }
                />
              </label>
              <label>
                ملاحظات داخلية للفريق
                <textarea
                  name="staff_notes"
                  maxLength={5000}
                  defaultValue={r.staff_notes ?? ""}
                />
              </label>
              <label>
                حالة الطلب
                <select name="status" defaultValue={r.status}>
                  {inquiryStatuses.map((s) => (
                    <option key={s} value={s}>
                      {
                        (
                          {
                            pending: "قيد المراجعة",
                            quoted: "تم عرض السعر",
                            resolved: "تم الحل",
                            closed: "مغلق",
                          } as Record<string, string>
                        )[s]
                      }
                    </option>
                  ))}
                </select>
              </label>
            </ApiForm>
          </article>
        ))}
        {!id && (inquiryCount ?? 0) > inquiryPageSize && (
          <nav
            aria-label="صفحات طلبات قطع الغيار"
            className="admin-orders-pagination"
          >
            {inquiryPage > 1 && (
              <Link
                className="button secondary"
                href={`/admin?${new URLSearchParams({ module: "inquiries", ...(selectedInquiryStatus ? { status: selectedInquiryStatus } : {}), page: String(inquiryPage - 1) })}`}
              >
                الصفحة السابقة
              </Link>
            )}
            <span>
              صفحة {inquiryPage} من{" "}
              {Math.ceil((inquiryCount ?? 0) / inquiryPageSize)} ·{" "}
              {inquiryCount ?? 0} سجل
            </span>
            {inquiryPage * inquiryPageSize < (inquiryCount ?? 0) && (
              <Link
                className="button secondary"
                href={`/admin?${new URLSearchParams({ module: "inquiries", ...(selectedInquiryStatus ? { status: selectedInquiryStatus } : {}), page: String(inquiryPage + 1) })}`}
              >
                الصفحة التالية
              </Link>
            )}
          </nav>
        )}
      </div>
    );
  } else if (module === "vehicles") {
    const [models, configs, generations, modelYears, { brands }] =
      await Promise.all([
        allRows<any>("vehicle_models"),
        allRows<any>("vehicle_configs"),
        allRows<any>("vehicle_generations"),
        allRows<any>("vehicle_model_years"),
        vehicleCatalog(),
      ]);
    const media = await siteMedia([
      ...brands.map((b) => `brand-${b.slug}-photo`),
      ...models.map((m) => `model-${m.brand}-${m.slug}`),
    ]);
    content = (
      <AdminVehicles
        media={media}
        brands={brands}
        modelYears={modelYears}
        models={models}
        configs={configs}
        generations={generations}
        initialId={id}
      />
    );
  } else if (module === "promotions") {
    const coupons = (await nativeEnv().DB.prepare("SELECT c.* FROM coupons c WHERE NOT EXISTS(SELECT 1 FROM abandoned_carts a WHERE a.code=c.code) ORDER BY c.code").all()).results;
    content = (
      <div className="two-col">
        <section className="panel stack">
          <h2>الكوبونات</h2>
          <Link className="button secondary" href="/admin?module=promotions">
            كوبون جديد
          </Link>
          {coupons.map((c) => (
            <Link key={c.code} href={"/admin?module=promotions&id=" + c.code}>
              {c.code} · {c.redemptions} / {c.max_redemptions} استخدام
            </Link>
          ))}
          <small>كوبون واحد لكل طلب. سعر التخفيض بيتعدل من المنتج.</small>
        </section>
        <AdminCoupon
          key={id ?? "new"}
          initial={
            coupons.find((c) => c.code === id) ?? {
              code: "",
              kind: "percentage",
              amount: 10,
              starts_at: new Date().toISOString(),
              ends_at: new Date(Date.now() + 86400000 * 30).toISOString(),
              max_redemptions: 10,
              per_customer_limit: 1,
              scope_category: null,
            }
          }
        />
      </div>
    );
  } else if (module === "settings") {
    const { data: currentSettings, error: settingsError } = await db
      .from("site_settings")
      .select("value")
      .eq("key", "storefront")
      .maybeSingle();
    if (settingsError) throw settingsError;
    content = (
      <div className="stack admin-settings-redesign" lang="ar" dir="rtl">
        <MerchantForm
          title="بيانات المتجر"
          action="admin-settings"
          groups={[
            {title:"اسم المتجر",paths:["storeName.ar","storeName.en"]},
            {title:"التواصل مع العملاء",paths:["support.phone","support.whatsapp","support.email"]},
            {title:"روابط التواصل الاجتماعي",paths:["support.facebook","support.instagram"],collapsed:true},
            {title:"محتوى الواجهة",paths:["heroImage","heroTitle.ar","heroTitle.en","heroIntro.ar","heroIntro.en"],collapsed:true},
          ]}
          initial={{
            heroImage: "/images/cyan/hero-blue.webp",
            heroTitle: {
              ar: "قطع غيار عربيتك…\nمن غير تدوير.",
              en: "The right parts for your car…\nWithout the runaround.",
            },
            heroIntro: {
              ar: "اختار عربيتك، واعرف قطع الغيار المناسبة ليها، وقارن الأسعار واطلب بكل سهولة.",
              en: "Choose your car, find the parts that fit, compare prices and order with confidence.",
            },
            storeName: { ar: "MOPC", en: "MOPC" },
            ...currentSettings?.value,
          }}
          fields={[
            {
              path: "heroImage",
              label:
                "الصورة الافتراضية",
              required: true,
            },
            { path: "support.phone", label: "خدمة العملاء (+20...)" },
            { path: "support.whatsapp", label: "واتساب (+20...)" },
            { path: "support.email", label: "بريد خدمة العملاء" },
            { path: "support.facebook", label: "Facebook" },
            { path: "support.instagram", label: "Instagram" },
            ...["ar", "en"].flatMap((lang) => [
              {
                path: "storeName." + lang,
                label: "اسم المتجر · " + (lang === "ar" ? "عربي" : "إنجليزي"),
                required: true,
              },
              {
                path: "heroTitle." + lang,
                label:
                  "عنوان الواجهة · " +
                  (lang === "ar" ? "عربي" : "إنجليزي") +
                  "",
                type: "textarea" as const,
                required: true,
              },
              {
                path: "heroIntro." + lang,
                label: "وصف الواجهة · " + (lang === "ar" ? "عربي" : "إنجليزي"),
                type: "textarea" as const,
              },
            ]),
          ]}
        />

        <section className="panel stack">
          <h2>حالة وسائل الدفع</h2>
          <p>
            الدفع عند الاستلام:{" "}
            {process.env.COD_ENABLED === "true" ? "متاح" : "غير مفعّل"}
          </p>
          <p>
            البطاقات والتقسيط عبر EasyKash:{" "}
            {process.env.EASYKASH_API_KEY
              ? "تم إعداد الربط"
              : "الربط غير مُعدّ"}
          </p>
          <p>
            التحويلات عبر InstaPay والمحافظ الإلكترونية: متاحة مع مراجعة الدفع
            يدويًا
          </p>
          <p className="muted">
            وسائل الدفع بتتفعّل من إعدادات الاستضافة، مش من الصفحة دي. تقدر تدير
            صور الواجهة من{" "}
            <Link href="/admin?module=hero-slideshow">بانرات الواجهة</Link> أو{" "}
            <Link href="/admin?module=branding">الهوية البصرية</Link>.
          </p>
          <details>
            <summary>إعدادات التشغيل التقنية</summary>
            <AdminCheckoutReadiness />
            <p>
              أرشفة محركات البحث:{" "}
              {process.env.STORE_LAUNCH_APPROVED === "true"
                ? "مفعّلة"
                : "متوقفة"}
              . التحليلات:{" "}
              {process.env.MOPC_ACTIVITY_ENABLED === "true" ? "مفعّلة" : "متوقفة"}.
            </p>
            <p>
              المنتجات التجريبية مستبعدة من إتمام الطلبات على الإنتاج. مفاتيح
              مزودي الدفع بتتدار في بيئة النشر ومش بتظهر هنا.
            </p>
          </details>
        </section>
      </div>
    );
  } else redirect("/admin");
  return (
    <AdminWorkspace module={module} email={admin.email ?? "Administrator"}>
      {content}
    </AdminWorkspace>
  );
}

