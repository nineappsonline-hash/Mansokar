// Only storefront routes need the storefront overrides; preserve cascade order.
import "./mopc-premium-v2.css";
import "./mopc-showroom.css";
import "./mopc-premium-final.css";
import "./shopcartpro-listing.css";
import { ShopCartProHeader } from "./shopcartpro-header";
import { ShopCartProFooter } from "./shopcartpro-footer";
import responsive from "./shell-responsive.module.css";
import { SearchBox } from "./search";
import { CartCount } from "./cart-count";
import { Newsletter } from "./newsletter";
import { LazyChatWidget } from "./lazy-chat-widget";
import cyan from "./cyan-storefront.module.css";
import { configured, siteMedia, storefrontSettings } from "@/lib/db";
import { BrandLogo } from "./brand-logo";
import { Analytics } from "./analytics";
import { WebVitalsReporter } from "./web-vitals-reporter";
import Link from "next/link";
import {
  ShoppingCart,
  UserRound,
  ArrowUpRight,
  CarFront,
  Heart,
  Home,
  ChevronDown,
  Tags,
} from "lucide-react";
import { Language, VehicleSync, CartSync, ClearVehicle } from "./shell-client-controls";
import type { Locale, Vehicle } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import styles from "./storefront.module.css";
export async function Shell({
  locale,
  vehicle,
  children,
  home = false,
  navBrands = [],
  shellData,
}: {
  locale: Locale;
  vehicle?: Vehicle;
  children: React.ReactNode;
  home?: boolean;
  navBrands?: { slug: string; name: string; ar: string }[];
  shellData?: Promise<[
    Awaited<ReturnType<typeof storefrontSettings>>,
    Awaited<ReturnType<typeof siteMedia>>,
  ]>;
}) {
  const w = t(locale);
  // Reuse the request started by the route so the shared header and footer
  // don't introduce a fresh database/storage waterfall after page rendering.
  const [settings, media] = await (shellData ?? Promise.all([
    storefrontSettings(),
    siteMedia(["logo"]),
  ]));
  return (
    <div
      className={`${styles.store} ${cyan.theme} mopc-cyan${home ? " storefront-home" : ""}`}
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <VehicleSync id={vehicle?.id} />
      <CartSync />
      {process.env.ANALYTICS_ENABLED === "true" && (
        <Analytics locale={locale} enabled />
      )}
      <a href="#main" className="skip">
        {locale === "ar" ? "انتقل للمحتوى" : "Skip to content"}
      </a>
      <div className="premium-announcement premium-first-order" aria-label={locale === "ar" ? "خصم 5% لأول طلب بكود FIRST5" : "5% off your first order with code FIRST5"}>
        <div className="premium-first-order-viewport">
          <div className="premium-announcement-track">
            {Array.from({ length: 2 }, (_, group) => (
              <div className="premium-first-order-group" key={group} aria-hidden={group === 1 ? true : undefined}>
                {Array.from({ length: 5 }, (_, item) => (
                  <span className="premium-first-order-item" key={item} dir={locale === "ar" ? "rtl" : "ltr"}>
                    <span className="premium-first-order-sparkle" aria-hidden="true">✦</span>
                    <strong>{locale === "ar" ? "خصم 5% على أول طلب ليك" : "5% OFF YOUR FIRST ORDER"}</strong>
                    <span className="premium-first-order-intro">{locale === "ar" ? "استخدم كود" : "Use code"}</span>
                    <b className="premium-first-order-code" dir="ltr">FIRST5</b>
                    <span className="premium-first-order-arrow" aria-hidden="true">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ShopCartProHeader
        locale={locale}
        home={home}
        logo={media.logo?.url}
        navBrands={navBrands}
      />
      {vehicle && (
        <div className="vehicle-bar shell">
          <CarFront size={16} /> {w.selected}: {vehicle.name[locale]}{" "}
          <ClearVehicle locale={locale} />{" "}
          <Link href={`/${locale}#brands`}>
            {locale === "ar" ? "تغيير" : "Change"}
          </Link>
        </div>
      )}
      <main id="main">{children}</main>
      <ShopCartProFooter locale={locale} logo={media.logo?.url} contact={settings.contact?.[locale]}/>
      <LazyChatWidget locale={locale} enabled={configured()} />
    </div>
  );
}

function FooterGroup({
  title,
  links,
}: {
  title: string;
  links: [string, string][];
}) {
  const content = links.map(([label, href]) => (
    <Link key={href} href={href}>
      {label}
    </Link>
  ));
  return (
    <>
      <div className={responsive.desktopGroup}>
        <h3>{title}</h3>
        {content}
      </div>
      <details className={responsive.mobileGroup}>
        <summary>
          {title}
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div>{content}</div>
      </details>
    </>
  );
}
