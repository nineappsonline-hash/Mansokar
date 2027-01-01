"use client";
import commerce from "./commerce.module.css";
import { InstaPayButton } from "./instapay-button";
import {
  shippingGovernorates,
  shippingWindow,
  type ShippingArea,
} from "@/lib/shipping";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale, Vehicle } from "@/lib/catalog";
import { money } from "@/lib/catalog";
import { readCanonicalCart, canonicalCartItems } from "@/lib/cart";
import { recoveryCartId, rotateRecoveryCart, rememberCartConsent, readCartConsent, syncRecoveryCart } from "@/lib/cart-recovery-client";
import { trackCommerceEvent } from "./commerce-funnel-tracker";
import { activityConsentCookie,activitySourceKey,activitySourceInput } from "@/lib/store-activity";
import { t } from "@/lib/i18n";
import {
  WALLET_NUMBER,
  isManualPayment,
  type PaymentMethod,
} from "@/lib/payments";
import {
  ArrowRight,
  Banknote,
  Barcode,
  CreditCard,
  Headphones,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Truck,
  Upload,
} from "lucide-react";
function TransferReceiptInput({ locale }: { locale: Locale }) {
  const [fileName, setFileName] = useState("");
  return (
    <label className="checkout-file">
      <span className="checkout-file-icon">
        {fileName ? (
          <ShieldCheck size={16} strokeWidth={1.9} />
        ) : (
          <Upload size={16} strokeWidth={1.9} />
        )}
      </span>
      <span className="checkout-file-text" aria-live="polite">
        <strong>
          {fileName
            ? locale === "ar"
              ? "تم اختيار الإيصال — اضغط لتغييره"
              : "Receipt selected — click to change"
            : locale === "ar"
              ? "ارفع إيصال التحويل"
              : "Attach transfer receipt"}
        </strong>
        {fileName && <small style={{ overflowWrap: "anywhere" }}>{fileName}</small>}
        <small>
          {fileName
            ? locale === "ar"
              ? "هيتم رفع الإيصال عند تأكيد الطلب."
              : "The receipt will be uploaded when you confirm the order."
            : locale === "ar"
              ? "صورة بصيغة PNG أو JPG"
              : "PNG or JPG image"}
        </small>
      </span>
      <input
        name="proof"
        type="file"
        accept="image/*"
        required
        aria-label={locale === "ar" ? "إيصال التحويل" : "Transfer receipt"}
        onChange={(event) => {
          setFileName(event.currentTarget.files?.[0]?.name ?? "");
        }}
      />
    </label>
  );
}

// Lightweight original vector symbols for the four available payment choices.
// Authentic payment-brand marks; descriptive text is always present alongside images.
function PaymentArtwork({ method }: { method: "card" | "instapay" | "wallet" }) {
  if (method === "card") return (
    <span className="checkout-payment-brands" aria-label="Visa and Mastercard">
      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Visa_Brandmark_2021.svg/330px-Visa_Brandmark_2021.svg.png" width="67" height="40" alt="Visa" loading="lazy" decoding="async" />
      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Mastercard_2019_logo.svg/330px-Mastercard_2019_logo.svg.png" width="56" height="38" alt="Mastercard" loading="lazy" decoding="async" />
    </span>
  );
  if (method === "instapay") return (
    <img className="checkout-payment-logo" src="https://upload.wikimedia.org/wikipedia/commons/2/20/InstaPay_Logo.png" width="86" height="65" alt="InstaPay" loading="lazy" decoding="async" />
  );
  return (
    <img className="checkout-payment-logo checkout-payment-wallet-logo" src="https://media.elbalad.news/2024/10/large/956/3/532.jpeg" width="98" height="70" alt="Vodafone Cash" loading="lazy" decoding="async" />
  );
}

// Isolated checkout client island: preserve payment, shipping, and order logic.
export function Checkout({
  locale,
  areas,
  methods,
  vehicle,
  addresses = [],
}: {
  addresses?: {
    id: string;
    name: string;
    phone: string;
    details: string;
    area_id?: string;
  }[];
  locale: Locale;
  areas: ShippingArea[];
  methods: PaymentMethod[];
  vehicle?: string;
}) {
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success">("error");
  const [busy, setBusy] = useState(false);
  const [area, setArea] = useState("");
  const [governorate, setGovernorate] = useState("");
  const governorateOptions = shippingGovernorates(areas, locale);
  const deliveryOptions =
    governorateOptions.find((g) => g.value === governorate)?.areas ?? [];
  const selectedShipping = areas.find((item) => item.id === area);
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? "instapay");
  const [quote, setQuote] = useState<{
    items: {
      id: string;
      name: Record<Locale, string>;
      quantity: number;
      unit_price: number;
      total: number;
      sku?: string | null;
      manufacturer?: string | null;
      type?: "oem" | "aftermarket" | null;
      partNumber?: string | null;
      imageUrl?: string | null;
      vehicles?: { brand: string; model: { ar: string; en: string } | string; year: number }[];
    }[];
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
  } | null>(null);
  const [cartPreview, setCartPreview] = useState<{
    items: { id: string; name: Record<Locale, string>; quantity: number; price: number; imageUrl?: string | null }[];
    subtotal: number;
  } | null>(null);
  const [cartPreviewError, setCartPreviewError] = useState(false);
  const [cartVersion, setCartVersion] = useState(0);
  useEffect(() => {
    const onCartChange = () => setCartVersion((value) => value + 1);
    window.addEventListener("store-change", onCartChange);
    window.addEventListener("storage", onCartChange);
    return () => {
      window.removeEventListener("store-change", onCartChange);
      window.removeEventListener("storage", onCartChange);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setCartPreview(null);
    setCartPreviewError(false);
    let lines: { id: string; qty: number }[];
    try { lines = readCanonicalCart(); }
    catch { setCartPreviewError(true); return; }
    if (!lines.length) {
      setCartPreview({ items: [], subtotal: 0 });
      return;
    }
    fetch("/api/products?ids=" + encodeURIComponent(lines.map((line) => line.id).join(",")) + "&locale=" + locale, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error("Products unavailable");
        return response.json();
      })
      .then((data) => {
        const products = data.products as Array<{ id: string; name: Record<Locale, string>; price: number; sale?: number | null; imageUrl?: string | null }>;
        if (lines.some((line) => !products.some((product) => product.id === line.id))) throw Error("Cart product missing");
        const items = lines.map((line) => {
          const product = products.find((p) => p.id === line.id)!;
          return { id: line.id, name: product.name, quantity: line.qty, price: product.sale ?? product.price, imageUrl: product.imageUrl };
        });
        setCartPreview({ items, subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0) });
      })
      .catch((error) => { if (error.name !== "AbortError") setCartPreviewError(true); });
    return () => controller.abort();
  }, [locale, cartVersion]);
  const [reviewed, setReviewed] = useState(false);
  const checkoutFormRef = useRef<HTMLFormElement>(null);
  const submitLockRef = useRef(false);
  const [quoteInput, setQuoteInput] = useState({ phone: "", coupon: "", email: "" });
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [cartOptIn,setCartOptIn]=useState(false);
  const [recoveryMessage,setRecoveryMessage]=useState("");
  useEffect(()=>{
    try{
      const saved=readCartConsent();
      if(saved){setQuoteInput(prev=>({...prev,email:saved}));setCartOptIn(true);}
      const url=new URL(location.href),token=new URLSearchParams(url.hash.slice(1)).get("recover");
      if(!token)return;
      history.replaceState(history.state,"",url.pathname+url.search);
      void fetch("/api/cart-recovery/restore",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})}).then(async r=>{
        if(!r.ok)throw Error("expired");
        const restored=await r.json();
        const merged=canonicalCartItems([...readCanonicalCart().filter(i=>!restored.items.some((x:{id:string})=>x.id===i.id)),...restored.items]);
        rotateRecoveryCart();localStorage.setItem("cart",JSON.stringify(merged));window.dispatchEvent(new Event("store-change"));
        setQuoteInput(prev=>({...prev,coupon:restored.code}));
        setRecoveryMessage(locale==="ar"?"رجّعنا السلة وحطينا كود الخصم. اكتب نفس الإيميل اللي وصلك عليه الكود.":"Your cart and coupon are restored. Use the email that received the offer.");
      }).catch(()=>setRecoveryMessage(locale==="ar"?"رابط استرجاع السلة غير صالح أو انتهت مدته.":"This cart recovery link is invalid or expired."));
    }catch{}
  },[locale]);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{if(cartOptIn&&/^\S+@\S+\.\S+$/.test(quoteInput.email)){
      rememberCartConsent(quoteInput.email,true);void syncRecoveryCart(locale,{email:quoteInput.email,optIn:true});
    }},400);
    return()=>window.clearTimeout(timer);
  },[locale,cartOptIn,quoteInput.email,cartVersion]);

  const router = useRouter();
  useEffect(() => {
    setQuote(null);
    setReviewed(false);
    if (!area || !/^01[0125][0-9]{8}$/.test(quoteInput.phone)) {
      setQuoteBusy(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setQuoteBusy(true);
      try {
        const response = await fetch("/api/checkout-quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            phone: quoteInput.phone,
            area,
            coupon: quoteInput.coupon,
            email: /^\S+@\S+\.\S+$/.test(quoteInput.email) ? quoteInput.email : undefined,
            items: readCanonicalCart(),
          }),
        });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || "Unable to calculate order");
        setQuote(data);
        setReviewed(true);
        setMessage("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setMessageTone("error");
        setMessage(error instanceof Error ? error.message : "Unable to calculate order");
      } finally {
        if (!controller.signal.aborted) setQuoteBusy(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [area, quoteInput.phone, quoteInput.coupon, quoteInput.email, cartVersion]);
  return (
    <div className={`${commerce.commerce} ${commerce.checkout} checkout-page`}>
      <a className={commerce.backLink} href={`/${locale}/cart`}>
        <ShoppingBag size={15} />
        {locale === "ar" ? "العودة إلى السلة" : "Back to your bag"}
      </a>
      <header className="checkout-header">
        <span className="checkout-eyebrow">
          <Lock size={12} strokeWidth={2.4} />
          {locale === "ar" ? "طلب ودفع آمن" : "Secure checkout"}
        </span>
        <h1>{locale === "ar" ? "كمّل طلبك" : "Complete your order"}</h1>
        <p>
          {locale === "ar"
            ? "اكتب بيانات التوصيل، اختار طريقة الدفع، وراجع إجمالي طلبك في نفس الصفحة."
            : "Enter delivery details, select payment, and review your total on this page."}
        </p>
        <div className="checkout-header-meta">
          <span>
            <ShieldCheck size={14} strokeWidth={1.9} />
            {locale === "ar" ? "دفع آمن" : "Secure payment"}
          </span>
          <span>
            <RotateCcw size={14} strokeWidth={1.9} />
            {locale === "ar" ? "إرجاع سهل" : "Easy returns"}
          </span>
          <span>
            <Headphones size={14} strokeWidth={1.9} />
            {locale === "ar" ? "دعم الطلبات" : "Order support"}
          </span>
        </div>
      </header>
      <a className="checkout-mobile-summary" href="#checkout-order-summary">
        <span><ShoppingBag size={19} aria-hidden="true"/><strong>{locale === "ar" ? "ملخص الطلب" : "Order summary"}</strong></span>
        <span>{quote ? money(quote.total, locale) : cartPreview?.items.length ? money(cartPreview.subtotal, locale) : cartPreview ? (locale === "ar" ? "السلة فاضية" : "Empty bag") : (locale === "ar" ? "تحميل السلة…" : "Loading bag…")} <ArrowRight size={17}/></span>
      </a>

      <form
        className="checkout-layout"
        ref={checkoutFormRef}
        onChange={(e) => {
          const target = e.target as unknown as { name?: string };
          if (
            target.name === "area" ||
            target.name === "governorate" ||
            target.name === "coupon"
          ) {
            setQuote(null);
            setReviewed(false);
          }
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (submitLockRef.current) return;
          submitLockRef.current = true;
          setBusy(true);
          try {
            const form = e.currentTarget;
            const formData = new FormData(form);
            const proof = formData.get("proof");
            formData.delete("proof");
            const fields = Object.fromEntries(formData);
            if (!methods.length)
              throw Error("No payment method has been enabled");
            if (!reviewed || !quote || quoteBusy)
              throw Error(locale === "ar" ? "استنى لحظة لحد ما نحسب الإجمالي النهائي." : "Please wait for the final total to be calculated.");
            let imageToken: string | undefined;
            if (isManualPayment(method)) {
              if (!(proof instanceof File) || !proof.size)
                throw Error(
                  locale === "ar"
                    ? "ارفع إيصال التحويل علشان تكمّل الطلب."
                    : "Please upload the transfer receipt to complete the order.",
                );
              const upload = new FormData();
              upload.append("image", proof);
              const uploadResponse = await fetch("/api/upload", {
                method: "POST",
                body: upload,
              });
              const uploadData = await uploadResponse.json();
              if (!uploadResponse.ok) throw Error(uploadData.error);
              imageToken = uploadData.token;
              if (!imageToken)
                throw Error(
                  locale === "ar"
                    ? "مقدرناش نحفظ إيصال التحويل. جرّب تاني."
                    : "Unable to save the transfer receipt. Please try again.",
                );
            }
            let key = sessionStorage.getItem("checkout-key");
            if (!key) {
              key = crypto.randomUUID();
              sessionStorage.setItem("checkout-key", key);
            }
            let activitySource: unknown;
            try {
              if(localStorage.getItem(activityConsentCookie)==="yes"){
                const parsed=activitySourceInput.safeParse(sessionStorage.getItem(activitySourceKey));
                if(parsed.success)activitySource=parsed.data;
              }
            } catch { /* Analytics never blocks ordering. */ }
            const response = await fetch("/api/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...fields,
                method,
                imageToken,
                vehicle,
                review_total: quote.total,
                ...(activitySource ? {activity_source:activitySource} : {}),
                items: readCanonicalCart(),
                key,
                recovery_cart_id: recoveryCartId(),
                locale,
              }),
            });
            const data = await response.json();
            if (!response.ok) throw Error(data.error);
            // Order accepted by checkout API; payment completion is NOT implied.
            trackCommerceEvent("order_submitted");
            rotateRecoveryCart();
            localStorage.setItem("cart", "[]");
            window.dispatchEvent(new Event("store-change"));
            sessionStorage.removeItem("checkout-key");
            if (/^https?:\/\//.test(data.redirect))
              window.location.assign(data.redirect);
            else router.push(data.redirect);
          } catch (error) {
            // Keep the valid quote visible after upload/payment failures.
            // Only invalidate it when the server reports a changed total.
            if (error instanceof Error && /total changed|الإجمالي.*تغير/i.test(error.message)) {
              setQuote(null);
              setReviewed(false);
              setCartVersion((value) => value + 1);
            }
            setMessageTone("error");
            setMessage(
              error instanceof Error ? error.message : "Checkout failed",
            );
          } finally {
            submitLockRef.current = false;
            setBusy(false);
          }
        }}
      >
        <div className="checkout-main">
          <section className="checkout-panel">
            <div className="checkout-panel-head">
              <span className="checkout-panel-icon">
                <MapPin size={20} strokeWidth={1.8} />
              </span>
              <div>
                <span className="checkout-panel-kicker">
                  {locale === "ar" ? "عنوان وبيانات الاستلام" : "Delivery information"}
                </span>
                <h2 className="checkout-panel-title">
                  {locale === "ar" ? "بيانات التوصيل" : "Delivery details"}
                </h2>
                <p className="checkout-panel-sub">
                  {locale === "ar"
                    ? "أدخل عنوان التوصيل وتفاصيل الاتصال."
                    : "Enter your delivery address and contact information."}
                </p>
              </div>
            </div>

            {addresses.length > 0 && (
              <div className="checkout-saved">
                <div className="checkout-saved-head">
                  <span className="checkout-saved-label">
                    {locale === "ar" ? "العناوين المحفوظة" : "Saved addresses"}
                  </span>
                  <span className="checkout-saved-hint">
                    {locale === "ar" ? "اضغط لملء البيانات" : "Tap to autofill"}
                  </span>
                </div>
                <div className="checkout-saved-grid">
                  {addresses.map((addr) => (
                    <button
                      type="button"
                      key={addr.id}
                      className="saved-address-card"
                      onClick={(e) => {
                        const form = e.currentTarget.form;
                        if (!form) return;
                        for (const [key, value] of Object.entries({
                          name: addr.name,
                          phone: addr.phone,
                          address: addr.details,
                        })) {
                          const field = form.elements.namedItem(
                            key,
                          ) as HTMLInputElement | null;
                          if (field) field.value = value;
                        }
                        const savedGovernorate = governorateOptions.find((g) =>
                          g.areas.some((a) => a.id === addr.area_id),
                        );
                        setQuoteInput((current) => ({ ...current, phone: addr.phone.trim() }));
                        setGovernorate(savedGovernorate?.value ?? "");
                        setArea(savedGovernorate ? addr.area_id! : "");
                        setMessage("");
                        setQuote(null);
                        setReviewed(false);
                      }}
                    >
                      <span className="saved-address-icon">
                        <MapPin size={16} strokeWidth={1.9} />
                      </span>
                      <span className="saved-address-info">
                        <span className="saved-address-name">{addr.name}</span>
                        <span className="saved-address-details">
                          {addr.details}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="checkout-field-grid">
              <label className="checkout-label">
                <span>{locale === "ar" ? "الاسم بالكامل" : "Full name"}</span>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  className="checkout-input"
                />
              </label>
              <label className="checkout-label">
                <span>
                  <Phone size={14} strokeWidth={1.9} />
                  {locale === "ar"
                    ? "رقم موبايل مصري"
                    : "Egyptian mobile number"}
                </span>
                <input
                  name="phone"
                  onChange={(e) => setQuoteInput((current) => ({ ...current, phone: e.target.value.trim() }))}
                  required
                  pattern="01[0125][0-9]{8}"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="01xxxxxxxxx"
                  className="checkout-input"
                />
              </label>
              <label className="checkout-label checkout-field-full">
                <span>
                  <Mail size={14} strokeWidth={1.9} />
                  {locale === "ar"
                    ? "البريد الإلكتروني (اختياري)"
                    : "Email (optional)"}
                </span>
                <input
                  name="email"
                  type="email"
                  value={quoteInput.email}
                  onChange={e=>{
                    const email=e.target.value.trim();
                    if(cartOptIn){setCartOptIn(false);rememberCartConsent("",false);void syncRecoveryCart(locale,{email:"",optIn:false});}
                    setQuoteInput(previous=>({...previous,email}));
                  }}
                  maxLength={200}
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@example.com"
                  className="checkout-input"
                />
              </label>
              <label className="checkout-field-full" style={{display:"flex",alignItems:"flex-start",gap:10,fontSize:13,lineHeight:1.8}}>
                <input type="checkbox" checked={cartOptIn} onChange={e=>{const checked=e.target.checked;setCartOptIn(checked);if(checked&&/^\S+@\S+\.\S+$/.test(quoteInput.email)){rememberCartConsent(quoteInput.email,true);void syncRecoveryCart(locale,{email:quoteInput.email,optIn:true});}if(!checked){rememberCartConsent("",false);void syncRecoveryCart(locale,{email:"",optIn:false});}}}/>
                <span>{locale==="ar"?"موافق يوصلي تذكير بالسلة وعرض خصم على الإيميل (اختياري).":"Email me a cart reminder and discount offer (optional)."}</span>
              </label>
              <label className="checkout-label checkout-field-full">
                <span>
                  <MapPin size={14} strokeWidth={1.9} />
                  {locale === "ar" ? "المحافظة" : "Governorate"}
                </span>
                <select
                  name="governorate"
                  required
                  value={governorate}
                  disabled={busy}
                  onChange={(e) => {
                    setGovernorate(e.target.value);
                    setArea("");
                    setMessage("");
                  }}
                  className="checkout-select"
                >
                  <option value="">
                    {locale === "ar" ? "اختار المحافظة" : "Select governorate"}
                  </option>
                  {governorateOptions.map((g) => (
                    <option value={g.value} key={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>
              {governorate && (
                <fieldset
                  className={`${commerce.deliveryChoices} checkout-field-full`}
                  disabled={busy}
                >
                  <legend>
                    {locale === "ar"
                      ? "اختار طريقة التوصيل"
                      : "Choose delivery method"}
                  </legend>
                  <div className={commerce.deliveryGrid}>
                    {[...deliveryOptions]
                      .sort(
                        (a, b) =>
                          Number(a.service_type === "express") -
                          Number(b.service_type === "express"),
                      )
                      .map((option) => (
                        <label
                          key={option.id}
                          className={`${commerce.deliveryOption} ${area === option.id ? commerce.deliverySelected : ""}`}
                        >
                          <input
                            type="radio"
                            name="area"
                            value={option.id}
                            checked={area === option.id}
                            required
                            onChange={() => {
                              setArea(option.id);
                              setMessage("");
                              window.dispatchEvent(
                                new CustomEvent("analytics-event", {
                                  detail: { event: "add_shipping_info" },
                                }),
                              );
                            }}
                          />
                          <span>
                            <strong>
                              {option.service_type === "express"
                                ? locale === "ar"
                                  ? "توصيل سريع"
                                  : "Express delivery"
                                : locale === "ar"
                                  ? "توصيل عادي"
                                  : "Normal delivery"}
                            </strong>
                            {shippingWindow(option, locale) && (
                              <small>{shippingWindow(option, locale)}</small>
                            )}
                          </span>
                          <b>{money(option.amount, locale)}</b>
                        </label>
                      ))}
                  </div>
                </fieldset>
              )}
            </div>

            {area && (
              <p className="checkout-hint">
                {locale === "ar"
                  ? "مدة التوصيل من تأكيد الطلب وتوافر المنتجات. أيام العمل مش بتشمل الجمعة والعطلات الرسمية."
                  : "Delivery time runs from order confirmation and product availability. Business days exclude Fridays and public holidays."}
              </p>
            )}
            {!areas.length && (
              <p className="notice checkout-notice">
                {locale === "ar"
                  ? "التوصيل مش متاح حاليًا، علشان كده مش ممكن نكمّل الطلب."
                  : "No approved delivery areas. Checkout is unavailable."}
              </p>
            )}

            <hr className="checkout-divider" />

            <label className="checkout-label">
              <span>
                <MapPin size={14} strokeWidth={1.9} />
                {locale === "ar" ? "العنوان بالتفصيل" : "Detailed address"}
              </span>
              <textarea
                name="address"
                required
                minLength={10}
                maxLength={500}
                autoComplete="street-address"
                className="checkout-textarea"
              />
            </label>
            <label className="checkout-label">
              <span>
                <Barcode size={14} strokeWidth={1.9} />
                {locale === "ar" ? "ملاحظات التوصيل" : "Delivery notes"}
              </span>
              <textarea
                name="notes"
                maxLength={1000}
                className="checkout-textarea"
                rows={3}
              />
            </label>
            {recoveryMessage&&<p role="status" className="muted">{recoveryMessage}</p>}
            <label className="checkout-label checkout-coupon">
              <span>
                <Ticket size={14} strokeWidth={1.9} />
                {locale === "ar" ? "كود الخصم" : "Coupon code"}
              </span>
              <input
                name="coupon"
                value={quoteInput.coupon}
                onChange={(e) => setQuoteInput((current) => ({ ...current, coupon: e.target.value.trim() }))}
                maxLength={40}
                className="checkout-input"
                placeholder={
                  locale === "ar" ? "اكتب كود الخصم" : "Enter coupon code"
                }
              />
            </label>
          </section>

          <section className="checkout-panel">
            <div className="checkout-panel-head">
              <span className="checkout-panel-icon">
                <CreditCard size={20} strokeWidth={1.8} />
              </span>
              <div>
                <span className="checkout-panel-kicker">
                  {locale === "ar" ? "اختيار وسيلة الدفع" : "Select a payment method"}
                </span>
                <h2 className="checkout-panel-title">
                  {locale === "ar" ? "طريقة الدفع" : "Payment method"}
                </h2>
                <p className="checkout-panel-sub">
                  {locale === "ar"
                    ? "اختار طريقة الدفع المناسبة ليك. هتشوف الإجمالي قبل ما تأكد الطلب."
                    : "Choose how you'd like to pay. You can review the totals before confirming."}
                </p>
              </div>
            </div>

            <div className="payment-methods">
              {methods.length ? (
                <>
                  {methods.includes("card") && (
                    <div
                      className={`payment-method-card${method === "card" ? " selected" : ""}`}
                    >
                      <label className="payment-method-choice">
                        <input
                          className="payment-radio"
                          type="radio"
                          name="method"
                          value="card"
                          required
                          checked={method === "card"}
                          onChange={() => {
                            setMethod("card");
                            window.dispatchEvent(
                              new CustomEvent("analytics-event", {
                                detail: { event: "add_payment_info" },
                              }),
                            );
                          }}
                        />
                        <span className="payment-method-icon">
                          <PaymentArtwork method="card" />
                        </span>
                        <span className="payment-method-info">
                          <span className="payment-method-title">
                            {locale === "ar"
                              ? "فيزا والتقسيط"
                              : "Cards & installments"}
                          </span>
                          <span className="payment-method-sub">
                            {locale === "ar"
                              ? "بطاقة أو تقسيط عبر EasyKash"
                              : "Card or installments via EasyKash"}
                          </span>
                        </span>
                      </label>
                    </div>
                  )}
                  {methods.includes("instapay") && (
                    <div
                      className={`payment-method-card${method === "instapay" ? " selected" : ""}`}
                    >
                      <label className="payment-method-choice">
                        <input
                          className="payment-radio"
                          type="radio"
                          name="method"
                          value="instapay"
                          required
                          checked={method === "instapay"}
                          onChange={() => {
                            setMethod("instapay");
                            window.dispatchEvent(
                              new CustomEvent("analytics-event", {
                                detail: { event: "add_payment_info" },
                              }),
                            );
                          }}
                        />
                        <span className="payment-method-icon">
                          <PaymentArtwork method="instapay" />
                        </span>
                        <span className="payment-method-info">
                          <span className="payment-method-title">
                            {locale === "ar" ? "إنستاباي" : "InstaPay"}
                          </span>
                          <span className="payment-method-sub">
                            {locale === "ar"
                              ? "تحويل بنكي وإيصال."
                              : "Transfer & upload receipt."}
                          </span>
                        </span>
                      </label>

                    </div>
                  )}
                  {methods.includes("wallet") && (
                    <div
                      className={`payment-method-card${method === "wallet" ? " selected" : ""}`}
                    >
                      <label className="payment-method-choice">
                        <input
                          className="payment-radio"
                          type="radio"
                          name="method"
                          value="wallet"
                          required
                          checked={method === "wallet"}
                          onChange={() => {
                            setMethod("wallet");
                            window.dispatchEvent(
                              new CustomEvent("analytics-event", {
                                detail: { event: "add_payment_info" },
                              }),
                            );
                          }}
                        />
                        <span className="payment-method-icon">
                          <PaymentArtwork method="wallet" />
                        </span>
                        <span className="payment-method-info">
                          <span className="payment-method-title">
                            {locale === "ar" ? "محفظة إلكترونية" : "E-wallet"}
                          </span>
                          <span className="payment-method-sub">
                            {locale === "ar"
                              ? "تحويل للمحفظة وإيصال."
                              : "Wallet transfer & receipt."}
                          </span>
                        </span>
                      </label>

                    </div>
                  )}
                  {methods.includes("cod") && (
                    <div
                      className={`payment-method-card${method === "cod" ? " selected" : ""}`}
                    >
                      <label className="payment-method-choice">
                        <input
                          className="payment-radio"
                          type="radio"
                          name="method"
                          value="cod"
                          required
                          checked={method === "cod"}
                          onChange={() => {
                            setMethod("cod");
                            window.dispatchEvent(
                              new CustomEvent("analytics-event", {
                                detail: { event: "add_payment_info" },
                              }),
                            );
                          }}
                        />
                        <span className="payment-method-icon">
                          <Banknote size={24} aria-hidden="true" />
                        </span>
                        <span className="payment-method-info">
                          <span className="payment-method-title">
                            {locale === "ar" ? "الدفع عند الاستلام" : "Cash on delivery"}
                          </span>
                          <span className="payment-method-sub">
                            {locale === "ar"
                              ? "ادفع عند الاستلام."
                              : "Pay on delivery."}
                          </span>
                        </span>
                      </label>

                    </div>
                  )}

                </>
              ) : (
                <p className="notice checkout-notice">
                  {locale === "ar"
                    ? "لسه مفيش طريقة دفع متاحة."
                    : "No payment method has been activated."}
                </p>
              )}
            </div>
            {(method === "instapay" || method === "wallet") && (
              <div className="payment-method-details checkout-payment-extra">
                {method === "instapay" ? (
                  <InstaPayButton locale={locale} />
                ) : (
                  <p>{locale === "ar" ? "رقم المحفظة" : "Wallet number"}: <strong dir="ltr">{WALLET_NUMBER}</strong></p>
                )}
                <TransferReceiptInput key={method} locale={locale} />
              </div>
            )}
          </section>
        </div>

        <aside className="checkout-sidebar">
          <section id="checkout-order-summary" className="checkout-summary">
            <div className="checkout-summary-head">
              <div>
                <span className="checkout-panel-kicker">
                  {locale === "ar" ? "راجع مشترياتك" : "Review your items"}
                </span>
                <h2>{locale === "ar" ? "ملخص الطلب" : "Order summary"}</h2>
              </div>
              <span className="checkout-summary-icon">
                <ShoppingBag size={20} strokeWidth={1.8} />
              </span>
            </div>

            {quote ? (
              <div aria-live="polite">
                <div className="order-items">
                  {quote.items.map((item) => (
                    <div key={item.id} className="order-item">
                      <div className="order-item-image">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name[locale]}
                            loading="lazy"
                          />
                        ) : (
                          <Package size={24} strokeWidth={2} />
                        )}
                      </div>
                      <div className="order-item-info">
                        <p className="order-item-name">{item.name[locale]}</p>
                        <div className="order-item-full-details">
                          {item.type && (
                            <span className="order-item-detail">
                              {locale === "ar" ? "النوع" : "Type"}:{" "}
                              {item.type === "oem"
                                ? (locale === "ar" ? "أصلي OEM" : "Original OEM")
                                : (locale === "ar" ? "بديل Aftermarket" : "Aftermarket")}
                            </span>
                          )}
                          {item.manufacturer && (
                            <span className="order-item-detail">
                              {locale === "ar" ? "الشركة المصنعة" : "Manufacturer"}: {item.manufacturer}
                            </span>
                          )}
                          {(item.partNumber || item.sku) && (
                            <span className="order-item-detail">
                              {locale === "ar" ? "رقم القطعة" : "Part number"}: {item.partNumber || item.sku}
                            </span>
                          )}
                          {item.vehicles && item.vehicles.length > 0 && (
                            <details className="order-item-fitments">
                              <summary>{locale === "ar" ? "الموديلات والسنوات المسجّلة" : "Recorded models and years"} ({item.vehicles.length})</summary>
                              {item.vehicles.map((vehicle, index) => (
                                <span key={index}>
                                  {vehicle.brand} · {typeof vehicle.model === "string" ? vehicle.model : vehicle.model[locale]} · {vehicle.year}
                                </span>
                              ))}
                            </details>
                          )}
                          <span className="order-item-detail">
                            {locale === "ar" ? "العدد" : "Quantity"}: {item.quantity}
                          </span>
                          <span className="order-item-detail">
                            {locale === "ar" ? "سعر الوحدة" : "Unit price"}: {money(item.unit_price, locale)}
                          </span>
                        </div>
                      </div>
                      <span className="order-item-price">
                        {money(item.total, locale)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="order-breakdown">
                  <div className="order-line">
                    <span className="label">{t(locale).subtotal}</span>
                    <span>{money(quote.subtotal, locale)}</span>
                  </div>
                  <div className="order-line">
                    <span className="label">
                      {locale === "ar" ? "الخصم" : "Discount"}
                    </span>
                    <span>− {money(quote.discount, locale)}</span>
                  </div>
                  <div className="order-line">
                    <span className="label">
                      {locale === "ar" ? "التوصيل" : "Delivery"}
                    </span>
                    <span>{money(quote.shipping, locale)}</span>
                  </div>
                  <div className="order-line total">
                    <span className="label">
                      {locale === "ar" ? "الإجمالي" : "Total"}
                    </span>
                    <span>{money(quote.total, locale)}</span>
                  </div>
                </div>
              </div>
            ) : cartPreview?.items.length ? (
              <div aria-live="polite">
                <div className="order-items">
                  {cartPreview.items.map((item) => (
                    <div key={item.id} className="order-item">
                      <div className="order-item-image">
                        {item.imageUrl ? <img src={item.imageUrl} alt={item.name[locale]} loading="lazy" /> : <Package size={24} />}
                      </div>
                      <div className="order-item-info">
                        <p className="order-item-name">{item.name[locale]}</p>
                        <span className="order-item-detail">{locale === "ar" ? "العدد" : "Quantity"}: {item.quantity}</span>
                        <span className="order-item-detail">{locale === "ar" ? "سعر الوحدة" : "Unit price"}: {money(item.price, locale)}</span>
                      </div>
                      <span className="order-item-price">{money(item.price * item.quantity, locale)}</span>
                    </div>
                  ))}
                </div>
                <div className="order-breakdown">
                  <div className="order-line"><span className="label">{t(locale).subtotal}</span><span>{money(cartPreview.subtotal, locale)}</span></div>
                  {selectedShipping && (
                    <div className="order-line">
                      <span className="label">{locale === "ar" ? "التوصيل (تقديري)" : "Delivery (estimate)"}</span>
                      <span>{money(selectedShipping.amount, locale)}</span>
                    </div>
                  )}
                  <p className="checkout-cta-note">{locale === "ar" ? "الإجمالي النهائي بيتحدث تلقائيًا بعد إدخال رقم موبايل صحيح. مصاريف التوصيل بتظهر بمجرد اختيار طريقة الشحن." : "Final total updates automatically once a valid phone number is entered. Delivery charges appear when a shipping option is selected."}</p>
                </div>
              </div>
            ) : (
              <div className="checkout-summary-empty" aria-live="polite" aria-busy={!cartPreview && !cartPreviewError}>
                {!cartPreview && !cartPreviewError ? (
                  <div className="checkout-summary-skeleton"><span/><div><i/><i/></div><p>{locale === "ar" ? "بيتم تحميل مشترياتك..." : "Loading your items..."}</p></div>
                ) : (
                  <><ReceiptText size={20} strokeWidth={1.7}/><p>{cartPreviewError
                    ? (locale === "ar" ? "تعذر تحميل منتجات السلة." : "Could not load your cart.")
                    : (locale === "ar" ? "السلة فاضية." : "Your bag is empty.")} <a href={`/${locale}/cart`}>{locale === "ar" ? "راجع السلة" : "Review bag"}</a></p></>
                )}
              </div>
            )}

            <div className="checkout-policy-note"><ShieldCheck size={18} strokeWidth={1.7}/><span>
              {locale === "ar" ? "معلومات الدفع والتوصيل واضحة قبل التأكيد." : "Review payment and delivery details before confirming."}
              {" "}<a href={`/${locale}/contact`}>{locale === "ar" ? "تواصل معنا" : "Contact us"}</a>
            </span></div>

            <hr className="checkout-divider" />

            <label className="checkout-consent">
              <input name="consent" type="checkbox" required value="yes" />
              <span>
                {locale === "ar"
                  ? "قرأت الشروط وسياسة الإرجاع"
                  : "I have read the terms and returns policy"}{" "}
                <a href={`/${locale}/policies/returns`}>
                  {locale === "ar" ? "سياسة الإرجاع" : "Returns policy"}
                </a>
              </span>
            </label>

            <button
              className="checkout-button"
              disabled={busy || quoteBusy || !methods.length || !area || !quote}
            >
              {busy || quoteBusy
                ? "…"
                : locale === "ar" ? "تأكيد الطلب" : "Confirm order"}
              {!busy && <ArrowRight size={17} strokeWidth={2.2} />}
            </button>
            {!quote && !busy && (
              <p className="checkout-cta-note">
                <Lock size={12} strokeWidth={2} />
                {locale === "ar"
                  ? "الإجمالي النهائي بيتحسب تلقائيًا بعد اختيار التوصيل وإدخال رقم الموبايل."
                  : "Review your final total before placing your order."}
              </p>
            )}
            {message && (
              <p className={`checkout-message ${messageTone}`} role="alert">
                {message}
              </p>
            )}
          </section>
        </aside>
      </form>
    </div>
  );
}

