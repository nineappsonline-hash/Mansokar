"use client";
import commerce from "./commerce.module.css";
import { trackCommerceEvent } from "./commerce-funnel-tracker";
import { addCartItem, readCanonicalCart, canonicalCartItems } from "@/lib/cart";
import { partArt } from "@/lib/visuals";
import { groupVehicleYears } from "@/lib/vehicle-year-ranges";
import { useEffect, useState, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Truck,
  ArrowRight,
  ShoppingBag,
  ArrowUpRight,
  Check,
  Plus,
  Minus,
  GitCompareArrows,
  X,
  Copy,
  Package,
  ZoomIn,
} from "lucide-react";
import type { Locale, Product, Vehicle } from "@/lib/catalog";
import { CarContext } from "@/lib/public-product";
import { money } from "@/lib/catalog";
import { t } from "@/lib/i18n";
type CartLine = {
  id: string;
  qty: number;
  make?: string;
  model?: string;
  year?: number;
};
function read<T>(key: string, fallback: T): T {
  if (key === "cart") return readCanonicalCart() as T;
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("store-change"));
}
export function Language({ locale }: { locale: Locale }) {
  const path = usePathname();
  const params = useSearchParams();
  return (
    <a
      lang={locale === "ar" ? "en" : "ar"}
      href={
        path.replace(/^\/(ar|en)/, locale === "ar" ? "/en" : "/ar") +
        (params.size ? "?" + params.toString() : "")
      }
    >
      {locale === "ar" ? "EN" : "العربية"}
    </a>
  );
}
export function SelectVehicle({
  vehicles,
  locale,
}: {
  vehicles: Vehicle[];
  locale: Locale;
}) {
  const [id, setId] = useState(vehicles[0]?.id ?? "");
  const router = useRouter();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        document.cookie = `vehicle=${encodeURIComponent(id)};path=/;max-age=2592000;SameSite=Lax`;
        await fetch("/api/garage-active", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vehicle: id }),
        }).catch(() => {});
        router.push(`/${locale}/catalog?vehicle=${encodeURIComponent(id)}`);
        router.refresh();
      }}
      className="panel stack"
    >
      <label htmlFor="configuration">
        {locale === "ar"
          ? "السنة والموتور وتفاصيل العربية"
          : "Year, engine & vehicle details"}
      </label>
      <select
        id="configuration"
        value={id}
        onChange={(e) => setId(e.target.value)}
      >
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name[locale]}
          </option>
        ))}
      </select>

      <button className="button">
        {t(locale).parts} <span>↗</span>
      </button>
    </form>
  );
}
export function ProductActions({
  product,
  locale,
  vehicle,
  context,
}: {
  product: Pick<Product, "id" | "orderable" | "family">;
  locale: Locale;
  vehicle?: Vehicle;
  context?: CarContext;
}) {
  const router = useRouter();
  const [buying, setBuying] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="product-actions">
      <div className="quantity-row">
        <span className="quantity-label">{t(locale).quantity}</span>
        <div className="quantity">
          <button
            aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
            onClick={() => setQty(Math.max(1, qty - 1))}
          >
            <Minus size={16} />
          </button>
          <output>{qty}</output>
          <button
            aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
            onClick={() => setQty(Math.min(99, qty + 1))}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <button
        className="button product-add-to-cart"
        disabled={!product.orderable}
        data-analytics="add_to_cart"
        data-productid={product.id}
        onClick={() => {
          try {
            addCartItem(
              product.id,
              qty,
              false,
              vehicle
                ? {
                    make: vehicle.brand,
                    model: vehicle.model,
                    year: vehicle.year,
                  }
                : context
                  ? {
                      make: context.make,
                      model: context.model,
                      year: context.year,
                    }
                  : undefined,
            );
            trackCommerceEvent("add_to_cart");
            setAdded(true);
          } catch {
            setMessage(t(locale).cartStorageError);
          }
        }}
      >
        {added ? <Check size={18} /> : <ShoppingBag size={18} />}{" "}
        {added
          ? locale === "ar"
            ? "أضيفت للسلة"
            : "Added to cart"
          : t(locale).add}
      </button>
      <button
        type="button"
        className="button product-buy-now"
        disabled={!product.orderable || buying}
        onClick={() => {
          try {
            addCartItem(
              product.id,
              qty,
              true,
              vehicle
                ? {
                    make: vehicle.brand,
                    model: vehicle.model,
                    year: vehicle.year,
                  }
                : context
                  ? {
                      make: context.make,
                      model: context.model,
                      year: context.year,
                    }
                  : undefined,
            );
            trackCommerceEvent("add_to_cart");
            setBuying(true);
            router.push(`/${locale}/checkout`);
          } catch {
            setMessage(t(locale).cartStorageError);
          }
        }}
      >
        {buying ? t(locale).openingCheckout : t(locale).buyNow}
        <ArrowUpRight size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="product-compare"
        onClick={() => {
          const list = read<{ id: string; family: string }[]>("compare", []);
          if (list.some((p) => p.family !== product.family)) {
            setMessage(
              locale === "ar"
                ? "قارن قطعاً من نفس العائلة فقط"
                : "Compare products from the same part family",
            );
            return;
          }
          if (!list.some((p) => p.id === product.id) && list.length < 4)
            list.push({ id: product.id, family: product.family });
          save("compare", list);
          setMessage(
            locale === "ar" ? "أضيفت للمقارنة" : "Added to comparison",
          );
        }}
      >
        <GitCompareArrows size={16} />
        {t(locale).compare}
      </button>
      <p className="product-actions-message" role="status">
        {message}
      </p>
    </div>
  );
}
export function CopyPart({
  value,
  locale = "en",
}: {
  value: string;
  locale?: Locale;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
      aria-label={locale === "ar" ? "نسخ رقم القطعة" : "Copy part number"}
    >
      {value} {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}
export function Cart({
  products: initialProducts,
  locale,
}: {
  products: Product[];
  locale: Locale;
}) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [products, setProducts] = useState(initialProducts);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [compatibleVehicles, setCompatibleVehicles] = useState<Record<string, { brand: string; model: string; year: number }[]>>({});
  useEffect(() => {
    const refresh = () => setLines(read("cart", []));
    refresh();
    window.addEventListener("store-change", refresh);
    return () => window.removeEventListener("store-change", refresh);
  }, []);
  useEffect(() => {
    if (!lines.length) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    const controller = new AbortController();
    fetch(
      "/api/products?ids=" +
        encodeURIComponent(lines.map((i) => i.id).join(",")) +
        "&locale=" +
        locale,
      { signal: controller.signal },
    )
      .then((r) => {
        if (!r.ok) throw Error("Unavailable");
        return r.json();
      })
      .then((data) => {
        setProducts(data.products);
        setCompatibleVehicles(data.compatibleVehicles ?? {});
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setLoadError(true);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [lines]);
  const update = (items: CartLine[]) => {
    setLines(items);
    save("cart", items);
  };
  const total = lines.reduce((sum, line) => {
    const p = products.find((p) => p.id === line.id);
    return sum + (p ? (p.sale ?? p.price) * line.qty : 0);
  }, 0);
  return (
    <div className={`${commerce.commerce} ${commerce.cart}`}>
      <header className={commerce.header}>
        <span className={commerce.eyebrow}>
          {locale === "ar"
            ? "كل اختياراتك في مكان واحد"
            : "YOUR NEXT JOURNEY STARTS HERE"}
        </span>
        <h1>{locale === "ar" ? "سلة التسوق" : "Your shopping bag"}</h1>
        <p>
          {locale === "ar"
            ? "كل القطع اللي اخترتها هنا. كمّل طلبك لما تكون جاهز."
            : "A few great choices. Review your parts and get ready for the road."}
        </p>
        <a href={`/${locale}/catalog`}>
          {locale === "ar" ? "متابعة التسوق" : "Continue shopping"}{" "}
          <ArrowRight size={16} />
        </a>
      </header>
      <div className={commerce.cartLayout}>
        <div className={commerce.items}>
          <div className={commerce.itemsHeading}>
            <h2>{locale === "ar" ? "القطع المختارة" : "Selected parts"}</h2>
            <span>
              {lines.reduce((sum, line) => sum + line.qty, 0)}{" "}
              {locale === "ar" ? "قطعة" : "items"}
            </span>
          </div>
          {lines.length === 0 ? (
            <div className={commerce.empty}>
              <ShoppingBag size={44} strokeWidth={1.2} />
              <h2>
                {locale === "ar" ? "سلتك لسه فاضية" : "Your bag is waiting"}
              </h2>
              <p>
                {locale === "ar"
                  ? "اختار القطع المناسبة لعربيتك وضيفها للسلة."
                  : "Find the right parts for your car and add them to your bag."}
              </p>
              <a className="button" href={`/${locale}/catalog`}>
                {locale === "ar" ? "تصفح القطع" : "Explore the collection"}
                <ArrowRight size={16} />
              </a>
            </div>
          ) : (
            lines.map((line) => {
              const p = products.find((p) => p.id === line.id);
              const applications = groupVehicleYears(compatibleVehicles[line.id] ?? []);
              return (
                <article className="cart-row panel" key={line.id}>
                  <div className="cart-row-image">
                    {p ? (
                      <img
                        src={(p as any).imageUrl ?? partArt(p.category)}
                        alt={p.name[locale]}
                        loading="lazy"
                      />
                    ) : (
                      <div className="cart-image-placeholder">
                        <Package size={40} aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="cart-row-info">
                    <a href={p ? `/${locale}/products/${p.slug}` : undefined}>
                      {p?.name[locale] ??
                        (loading
                          ? locale === "ar"
                            ? "جار تحميل المنتج…"
                            : "Loading product…"
                          : locale === "ar"
                            ? "المنتج غير متاح — احذفه من السلة"
                            : "Product unavailable — please remove it")}
                    </a>
                    {p && (
                      <div className="cart-product-details">
                        <span>
                          {locale === "ar" ? "النوع" : "Type"}:{" "}
                          {p.type === "oem"
                            ? (locale === "ar" ? "أصلي OEM" : "Original OEM")
                            : (locale === "ar" ? "بديل Aftermarket" : "Aftermarket")}
                        </span>
                        {p.manufacturer && (
                          <span>{locale === "ar" ? "الشركة المصنعة" : "Manufacturer"}: {p.manufacturer}</span>
                        )}
                        {(p.partNumber || p.sku) && (
                          <span>{locale === "ar" ? "رقم القطعة" : "Part number"}: {p.partNumber || p.sku}</span>
                        )}
                        {line.make && (
                          <span className="cart-vehicle">
                            {locale === "ar" ? "العربية المختارة" : "Selected vehicle"}:{" "}
                            {line.make} {line.model} {line.year}
                          </span>
                        )}
                        {applications.length > 0 ? (
                          <details className="cart-compatible-vehicles">
                            <summary>{locale === "ar" ? "الموديلات المسجّلة" : "Recorded models"} ({applications.length})</summary>
                            {applications.map((application) => (
                              <span key={JSON.stringify([application.brand, application.model])}>
                                {application.brand} · {application.model} · <bdi dir="ltr">{application.years}</bdi>
                              </span>
                            ))}
                          </details>
                        ) : (
                          <span className="cart-fitment-note">
                            {locale === "ar"
                              ? "لا توجد بيانات توافق مؤكدة للعرض؛ راجع تفاصيل القطعة قبل الشراء"
                              : "No verified compatibility details available; review the product before ordering"}
                          </span>
                        )}
                        <span>{locale === "ar" ? "سعر الوحدة" : "Unit price"}: {money(p.sale ?? p.price, locale)}</span>
                        <strong>{locale === "ar" ? "إجمالي القطعة" : "Line total"}: {money((p.sale ?? p.price) * line.qty, locale)}</strong>
                      </div>
                    )}
                  </div>
                  <label>
                    {t(locale).quantity}
                    <input
                      type="number"
                      min="1"
                      max="99"
                      value={line.qty}
                      onChange={(e) =>
                        update(
                          lines.map((x) =>
                            x.id === line.id
                              ? {
                                  ...x,
                                  qty: Math.max(
                                    1,
                                    Math.min(99, Number(e.target.value) || 1),
                                  ),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    aria-label={locale === "ar" ? "حذف القطعة" : "Remove item"}
                    onClick={() =>
                      update(lines.filter((x) => x.id !== line.id))
                    }
                  >
                    <X size={18} />
                  </button>
                </article>
              );
            })
          )}
        </div>
        <aside className={commerce.summary}>
          <span className={commerce.eyebrow}>
            {locale === "ar" ? "كل التفاصيل" : "THE DETAILS"}
          </span>
          <h2>{locale === "ar" ? "ملخص السلة" : "Bag summary"}</h2>
          <div className={commerce.summaryLine}>
            <span>{t(locale).subtotal}</span>
            <strong>{loading && lines.length ? "…" : money(total, locale)}</strong>
          </div>
          <div className={commerce.summaryLine}>
            <span>{locale === "ar" ? "التوصيل" : "Delivery"}</span>
            <span>{locale === "ar" ? "يُحسب عند الدفع" : "At checkout"}</span>
          </div>
          {loadError && (
            <p role="alert">
              {locale === "ar"
                ? "مقدرناش نحمّل السلة. حدّث الصفحة وجرّب تاني."
                : "Could not load the cart. Please reload the page."}
            </p>
          )}
          <div className={commerce.total}>
            <span>
              {locale === "ar" ? "الإجمالي التقديري" : "Estimated total"}
            </span>
            <strong>{loading && lines.length ? "…" : money(total, locale)}</strong>
          </div>
          <p className="muted">
            {locale === "ar"
              ? "تتم إضافة رسوم التوصيل وتطبيق الخصم عند مراجعة الطلب."
              : "Delivery and any discounts are confirmed when you review your order."}
          </p>
          {!loading &&
            !loadError &&
            lines.length > 0 &&
            lines.every((line) =>
              products.some((p) => p.id === line.id && p.orderable),
            ) && (
              <a className="button" href={`/${locale}/checkout`}>
                {t(locale).checkout} <ArrowRight size={17} />
              </a>
            )}
          <div className={commerce.reassurance}>
            <ShieldCheck size={18} />
            <span>
              {locale === "ar"
                ? "مراجعة الطلب قبل التأكيد"
                : "Review your order before confirming"}
            </span>
          </div>
          <div className={commerce.reassurance}>
            <Truck size={18} />
            <span>
              {locale === "ar"
                ? "اختار منطقة التوصيل عند الدفع"
                : "Choose your delivery area at checkout"}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
export function Compare({
  products: initialProducts,
  locale,
  fit,
}: {
  products: Product[];
  locale: Locale;
  fit: Record<string, string>;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [fitments, setFitments] = useState(fit);
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    setIds(read<{ id: string }[]>("compare", []).map((p) => p.id));
  }, []);
  useEffect(() => {
    if (!ids.length) return;
    fetch(
      "/api/products?ids=" +
        encodeURIComponent(ids.join(",")) +
        "&locale=" +
        locale,
    )
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products ?? []);
        setFitments(data.fitments ?? {});
      })
      .catch(() => {});
  }, [ids]);
  const selected = products.filter((p) => ids.includes(p.id)).slice(0, 4);
  if (new Set(selected.map((p) => p.family)).size > 1)
    return (
      <div className="panel">
        <p>
          {locale === "ar"
            ? "يمكن مقارنة القطع من نفس العائلة فقط"
            : "Only products from the same part family can be compared."}
        </p>
        <button
          className="button"
          onClick={() => {
            save("compare", []);
            setIds([]);
          }}
        >
          {locale === "ar" ? "مسح المقارنة" : "Clear comparison"}
        </button>
      </div>
    );
  if (selected.length === 1)
    return (
      <section className="panel stack">
        <h2>
          {locale === "ar"
            ? "اختار قطعة ثانية للمقارنة"
            : "Choose a second product to compare"}
        </h2>
        <p>{selected[0].name[locale]}</p>
        <p>
          {locale === "ar"
            ? "تبدأ المقارنة عند اختيار قطعتين إلى أربع قطع من نفس العائلة."
            : "Comparison starts with 2–4 products from the same part family."}
        </p>
        <a
          className="button"
          href={`/${locale}/catalog?category=${encodeURIComponent(selected[0].category)}`}
        >
          {t(locale).catalog}
        </a>
        <button
          className="button secondary"
          onClick={() => {
            save("compare", []);
            setIds([]);
          }}
        >
          {locale === "ar" ? "مسح الاختيار" : "Clear selection"}
        </button>
      </section>
    );
  return (
    <>
      <p className="muted">
        {locale === "ar"
          ? "اختار ٢–٤ قطع من نفس العائلة للمقارنة."
          : "Select 2–4 products from one part family to compare."}
      </p>
      {selected.length === 1 && (
        <p className="notice">
          {locale === "ar"
            ? "أضف قطعة أخرى من نفس العائلة لبدء المقارنة"
            : "Add a second product from this family to start comparison."}
        </p>
      )}
      <div className="product-grid">
        {selected.map((p) => (
          <article className="panel stack" key={p.id}>
            <h2>{p.name[locale]}</h2>
            <p>
              {p.manufacturer} ·{" "}
              {p.type === "oem" ? "Original" : "After Market"}
            </p>
            <p className="price">{money(p.sale ?? p.price, locale)}</p>
            <p>{fitments[p.id]}</p>
            {Object.entries(p.specs).map(([key, value]) => (
              <p key={key} className="small">
                <span className="muted">{key}:</span> {value}
              </p>
            ))}
            <p>
              {p.warranty?.[locale] ??
                (locale === "ar"
                  ? "الضمان: غير موفر"
                  : "Warranty: not supplied")}
            </p>
            <a
              href={`/${locale}/products/${p.slug}`}
              className="button secondary"
            >
              {t(locale).view}
            </a>
            <button
              onClick={() => {
                const next = ids.filter((id) => id !== p.id);
                setIds(next);
                save(
                  "compare",
                  selected
                    .filter((x) => next.includes(x.id))
                    .map((x) => ({ id: x.id, family: x.family })),
                );
              }}
            >
              ×
            </button>
          </article>
        ))}
      </div>
      {!selected.length && (
        <a className="button" href={`/${locale}/catalog`}>
          {t(locale).catalog}
        </a>
      )}
    </>
  );
}
export function Gallery({
  locale,
  media = [],
  category = "filters",
  demo = true,
}: {
  locale: Locale;
  media?: { url: string; alt: { ar: string; en: string } }[];
  category?: string;
  demo?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [touch, setTouch] = useState(0);
  const items = media.length
    ? media
    : [
        {
          url: partArt(category),
          alt: {
            ar: "رسم توضيحي تجريبي، ليس صورة للقطعة",
            en: "Demo illustration, not an actual part photograph",
          },
        },
      ];
  if (!media.length && !demo)
    return (
      <div className="product-art large">
        <img
          src="/images/part-placeholder.svg"
          width={800}
          height={600}
          alt={
            locale === "ar"
              ? "صورة توضيحية عامة؛ صورة المنتج غير متاحة"
              : "Generic placeholder; product photo unavailable"
          }
        />
      </div>
    );
  const next = (direction: number) =>
    setIndex((index + direction + items.length) % items.length);
  return (
    <>
      <button
        className="product-art large"
        aria-label={locale === "ar" ? "تكبير الصورة" : "Enlarge image"}
        onClick={() => {
          setZoomOpen(true);
          dialog.current?.showModal();
        }}
      >
        <img
          src={items[index].url}
          alt={items[index].alt[locale]}
          width={800}
          height={600}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        <span className="product-zoom-icon" aria-hidden="true"><ZoomIn size={20} strokeWidth={1.8}/></span>
        {!media.length && <span className="product-demo-image-label">{locale === "ar" ? "رسم توضيحي تجريبي" : "DEMO / ILLUSTRATION"}</span>}
      </button>
      {items.length > 1 && (
        <div className="gallery-thumbs">
          {items.map((item, i) => (
            <button
              key={item.url}
              aria-label={`${locale === "ar" ? "صورة" : "Image"} ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <img
                src={item.url}
                alt={item.alt[locale]}
                width={96}
                height={72}
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        aria-label={
          locale === "ar" ? "صورة المنتج المكبرة" : "Enlarged product image"
        }
        className="lightbox"
        onClose={() => setZoomOpen(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") dialog.current?.close();
          if (e.key === "ArrowRight") next(1);
          if (e.key === "ArrowLeft") next(-1);
        }}
        onTouchStart={(e) => setTouch(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (Math.abs(e.changedTouches[0].clientX - touch) > 40)
            next(e.changedTouches[0].clientX < touch ? 1 : -1);
        }}
      >
        <button
          aria-label={locale === "ar" ? "إغلاق الصورة" : "Close enlarged image"}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {zoomOpen && (
          <img
            src={items[index].url}
            alt={items[index].alt[locale]}
            width={1200}
            height={900}
            decoding="async"
          />
        )}
        {items.length > 1 && (
          <div className="gallery-nav">
            <button
              aria-label={locale === "ar" ? "الصورة السابقة" : "Previous image"}
              onClick={() => next(-1)}
            >
              ←
            </button>
            <span>
              {index + 1} / {items.length}
            </span>
            <button
              aria-label={locale === "ar" ? "الصورة التالية" : "Next image"}
              onClick={() => next(1)}
            >
              →
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

export function VehicleSync({ id }: { id?: string }) {
  useEffect(() => {
    if (id)
      document.cookie = `vehicle=${encodeURIComponent(id)};path=/;max-age=2592000;SameSite=Lax`;
  }, [id]);
  return null;
}

export function CartSync() {
  useEffect(() => {
    let active = true;
    let authenticated = false;
    const persist = () => {
      if (authenticated)
        fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: read<CartLine[]>("cart", []) }),
        }).catch(() => {});
    };
    fetch("/api/cart")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.authenticated) return;
        authenticated = true;
        const merged = read<CartLine[]>("cart", []);
        for (const server of canonicalCartItems(data.items ?? [])) {
          const local = merged.find((x) => x.id === server.id);
          if (local) local.qty = Math.max(local.qty, server.qty);
          else merged.push(server);
        }
        save("cart", merged);
        persist();
      })
      .catch(() => {});
    window.addEventListener("store-change", persist);
    return () => {
      active = false;
      window.removeEventListener("store-change", persist);
    };
  }, []);
  return null;
}

export function ClearVehicle({ locale }: { locale: Locale }) {
  return (
    <button
      className="small"
      onClick={() => {
        document.cookie = "vehicle=;path=/;max-age=0;SameSite=Lax";
        window.location.assign(`/${locale}/catalog`);
      }}
    >
      {locale === "ar" ? "إلغاء اختيار العربية" : "Clear vehicle"}
    </button>
  );
}
export function MobileBuyBar({
  product,
  locale,
}: {
  product: Pick<Product, "id" | "orderable" | "price" | "sale">;
  locale: Locale;
}) {
  const [added, setAdded] = useState(false);
  return (
    <div className="mobile-buy-bar">
      <span>{money(product.sale ?? product.price, locale)}</span>
      <button
        className="button"
        disabled={!product.orderable}
        data-analytics="add_to_cart"
        data-productid={product.id}
        onClick={() => {
          const lines = read<CartLine[]>("cart", []);
          const line = lines.find((l) => l.id === product.id);
          if (line) line.qty = Math.min(99, line.qty + 1);
          else lines.push({ id: product.id, qty: 1 });
          save("cart", lines);
          trackCommerceEvent("add_to_cart");
          setAdded(true);
        }}
      >
        {added
          ? locale === "ar"
            ? "أضيفت للسلة"
            : "Added to cart"
          : t(locale).add}
      </button>
      <span className="sr-only" role="status">
        {added ? "Added / أضيفت" : ""}
      </span>
    </div>
  );
}
