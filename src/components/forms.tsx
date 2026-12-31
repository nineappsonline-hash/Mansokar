"use client";
import commerce from "./commerce.module.css";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale, Vehicle } from "@/lib/catalog";
import { t } from "@/lib/i18n";
export function ApiForm({
  action,
  children,
  label,
  extra = {},
  disabled = false,
  validate,
}: {
  action: string;
  children?: React.ReactNode;
  label: string;
  extra?: Record<string, unknown>;
  disabled?: boolean;
  validate?: () => string[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  return (
    <form
      className="stack"
      noValidate={Boolean(validate)}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        if (validate) {
          const issues = validate();
          if (issues.length) {
            setFailed(true);
            setMessage("راجع البيانات دي قبل الحفظ: " + issues.join(" • "));
            return;
          }
        }
        const locale =
          e.currentTarget.closest("[lang]")?.getAttribute("lang") === "ar"
            ? "ar"
            : "en";
        setBusy(true);
        setFailed(false);
        setMessage("");
        try {
          const form = new FormData(e.currentTarget);
          const body: Record<string, unknown> = {
            ui_locale: locale === "ar" ? "ar" : "en",
            locale: locale === "ar" ? "ar" : "en",
            ...Object.fromEntries(form),
            ...extra,
          };
          const image = form.get("image");
          if (image instanceof File && image.size) {
            const upload = new FormData();
            upload.append("image", image);
            const response = await fetch("/api/upload", {
              method: "POST",
              body: upload,
            });
            const result = await response.json();
            if (!response.ok) throw Error(result.error);
            body.imageToken = result.token;
          }
          delete body.image;
          const response = await fetch("/api/" + action, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data = await response.json();
          if (!response.ok) throw Error(data.error);
          setMessage(
            locale === "ar"
              ? action === "auth"
                ? data.message || "تم تسجيل الدخول."
                : action === "contact"
                  ? "طلبك وصلنا. هنتواصل معاك على رقم الموبايل اللي سجلته."
                  : action === "request"
                    ? "طلبك وصلنا وهنراجعه."
                    : action === "privacy-request"
                      ? "طلب حذف بياناتك وصلنا وهنراجعه."
                      : "تم الحفظ."
              : data.message || "Saved",
          );
          if (action === "auth") {
            const vehicle = document.cookie
              .split("; ")
              .find((v) => v.startsWith("vehicle="))
              ?.split("=")[1];
            if (vehicle)
              await fetch("/api/garage-active", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ vehicle: decodeURIComponent(vehicle) }),
              }).catch(() => {});
          }
          if (action === "request")
            window.dispatchEvent(
              new CustomEvent("analytics-event", {
                detail: { event: "request_part_submitted" },
              }),
            );
          if (data.redirect) {
            if (action === "auth" || action === "logout") {
              window.location.assign(data.redirect);
              return;
            }
            if (
              new URL(data.redirect, window.location.origin).href !==
              window.location.href
            )
              router.push(data.redirect);
          }
          router.refresh();
        } catch (error) {
          setFailed(true);
          setMessage(error instanceof Error ? error.message : "Request failed");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className="button" disabled={busy || disabled}>
        {busy ? "…" : label}
      </button>
      <p
        role={failed ? "alert" : "status"}
        className={
          failed ? "form-feedback form-feedback-error" : "form-feedback"
        }
        aria-live={failed ? "assertive" : "polite"}
      >
        {message}
      </p>
    </form>
  );
}
export function AuthForm({
  locale,
  configured,
  allowSignup = true,
  destination = "account",
}: {
  locale: Locale;
  configured: boolean;
  allowSignup?: boolean;
  destination?: "account" | "admin";
}) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const signup = allowSignup && mode === "signup";
  return (
    <div className="panel narrow">
      <h2>
        {signup
          ? locale === "ar"
            ? "إنشاء حساب"
            : "Create account"
          : locale === "ar"
            ? "تسجيل الدخول"
            : "Sign in"}
      </h2>
      {signup && (
        <p className="muted">
          {locale === "ar"
            ? "حسابك هيكون جاهز فورًا من غير تأكيد الإيميل."
            : "Your account is ready immediately, with no email confirmation."}
        </p>
      )}
      {!configured && (
        <p className="notice">
          {locale === "ar"
            ? "تسجيل الدخول مش متاح حاليًا. جرّب تاني بعد شوية."
            : "Accounts are temporarily unavailable. Try again shortly."}
        </p>
      )}
      <ApiForm
        action="auth"
        label={
          signup
            ? locale === "ar"
              ? "إنشاء حساب"
              : "Create account"
            : locale === "ar"
              ? "دخول"
              : "Sign in"
        }
        extra={{ locale, destination }}
        disabled={!configured}
      >
        <label>
          {locale === "ar" ? "البريد الإلكتروني" : "Email"}
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label>
          {locale === "ar" ? "كلمة المرور" : "Password"}
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        <input type="hidden" name="mode" value={signup ? "signup" : "login"} />
      </ApiForm>
      {allowSignup && (
        <button
          type="button"
          className="button secondary"
          onClick={() => setMode(signup ? "login" : "signup")}
        >
          {signup
            ? locale === "ar"
              ? "عندي حساب بالفعل"
              : "I already have an account"
            : locale === "ar"
              ? "إنشاء حساب جديد"
              : "Create a new account"}
        </button>
      )}
    </div>
  );
}
export function RequestForm({
  locale,
  vehicles,
  initialVehicle,
  initialDescription,
}: {
  locale: Locale;
  vehicles: Vehicle[];
  initialVehicle?: string;
  initialDescription?: string;
}) {
  const [selectedVehicle, setSelectedVehicle] = useState(
    initialVehicle ?? (initialDescription ? "other" : vehicles[0]?.id) ?? "other",
  );
  return (
    <div className="panel narrow">
      <ApiForm
        action="request"
        label={locale === "ar" ? "إرسال الطلب" : "Send inquiry"}
      >
        <label>
          {locale === "ar" ? "وسيلة التواصل" : "Contact email or phone"}
          <input name="contact" required minLength={6} maxLength={254} />
        </label>
        <label htmlFor="request-vehicle">
          {locale === "ar" ? "العربية" : "Vehicle"}
        </label>
        <select
          id="request-vehicle"
          name="vehicle"
          value={selectedVehicle}
          onChange={(e) => setSelectedVehicle(e.target.value)}
        >
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name[locale]}
            </option>
          ))}
          <option value="other">
            {locale === "ar"
              ? "عربيتي مش موجودة في القائمة"
              : "My vehicle is not listed"}
          </option>
        </select>
        {selectedVehicle === "other" && (
          <fieldset className="stack">
            <legend>
              {locale === "ar"
                ? "اكتب بيانات عربيتك علشان نساعدك نحدد القطعة"
                : "Describe your vehicle for manual review"}
            </legend>
            <label htmlFor="request-make">
              {locale === "ar" ? "العلامة" : "Make"}
            </label>
            <select name="make" id="request-make">
              <option value="opel">Opel / أوبل</option>
              <option value="peugeot">Peugeot / بيجو</option>
              <option value="citroen">Citroën / سيتروين</option>
              <option value="mg">MG / إم جي</option>
              <option value="chevrolet">Chevrolet / شيفروليه</option>
            </select>
            <label>
              {locale === "ar" ? "الموديل" : "Model"}
              <input name="model" required maxLength={100} />
            </label>
            <label>
              {locale === "ar" ? "السنة" : "Year"}
              <input name="year" type="number" required min={1950} max={2100} />
            </label>
            <label>
              {locale === "ar" ? "الموتور" : "Engine"}
              <input name="engine" required maxLength={100} />
            </label>
            <p className="muted">
              {locale === "ar"
                ? "البيانات دي بتساعدنا نفهم طلبك، وفريقنا هيأكدلك القطعة المناسبة قبل الشراء."
                : "These details describe your inquiry and do not confirm compatibility with any part."}
            </p>
          </fieldset>
        )}
        <label>
          {locale === "ar" ? "صف القطعة" : "Describe the part"}
          <textarea
            name="description"
            defaultValue={initialDescription}
            required
            minLength={10}
            maxLength={3000}
          />
        </label>
        <label className="check">
          <input type="checkbox" name="consent" value="yes" required />
          {locale === "ar"
            ? "أوافق على استخدام بياناتي للرد على الطلب"
            : "I consent to my details being used to respond to this inquiry."}
        </label>
        <label>
          {locale === "ar"
            ? "صورة اختيارية · حتى ٥ ميجابايت"
            : "Optional photo · maximum 5 MB"}
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
      </ApiForm>
    </div>
  );
}
