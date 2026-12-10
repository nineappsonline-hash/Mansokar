// Only storefront routes need the storefront overrides; preserve cascade order.
import "./mopc-premium-v2.css";
import "./mopc-showroom.css";
import "./mopc-premium-final.css";
import "./shopcartpro-skin.css";
import { MobileNavigation } from "./mobile-navigation";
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
      <header className="header">
        <div className="shell header-inner">
          <Link
            href={`/${locale}`}
            className="logo"
            aria-label={
              (settings.storeName?.[locale] ??
                (locale === "ar" ? "MOPC" : "MOPC")) +
              (locale === "ar" ? " الرئيسية" : " home")
            }
          >
            <BrandLogo
              className="store-logo-image"
              src={media.logo?.url || "/images/mopc/logo-dark.png"}
              alt={locale === "ar" ? "MOPC — قطع غيار العربيات" : "MOPC"}
            />
            {locale === "ar" && (
              <span className="store-name-ar" lang="ar">
                {"موبِك"}
              </span>
            )}
          </Link>
          <nav
            className="premium-desktop-nav"
            aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}
          >
            <Link className={home ? "nav-active" : ""} href={`/${locale}`}>
              <Home size={22} />
              {locale === "ar" ? "الرئيسية" : "Home"}
            </Link>
            <details className="brand-nav-menu">
              <summary>
                {locale === "ar" ? "تصفح حسب الماركة" : "Shop by make"}
                <ChevronDown size={19} />
              </summary>
              <div>
                {navBrands.map((b) => (
                  <Link key={b.slug} href={`/${locale}/brands/${b.slug}`}>
                    {locale === "ar" ? b.ar : b.name}
                  </Link>
                ))}
              </div>
            </details>
            <Link href={`/${locale}/offers`}>
              <Tags size={22} />
              {w.offers}
            </Link>
            <Link href={`/${locale}/garage`}>
              <CarFront size={22} />
              {w.garage}
            </Link>
            <Link className="cyan-nav-catalog" href={`/${locale}/catalog`}>
              {w.catalog}
            </Link>
          </nav>
          <div className="header-search-box">
            <SearchBox locale={locale} />
          </div>
          <div className="header-tools">
            <Link
              href={`/${locale}/cart`}
              className="header-tool"
              aria-label={w.cart}
            >
              <span>
                <ShoppingCart size={29} />
                <CartCount />
              </span>
              <b>{locale === "ar" ? "السلة" : "Cart"}</b>
            </Link>
            <Link
              href={`/${locale}/favorites`}
              className="header-tool"
              aria-label={locale === "ar" ? "المفضلة" : "Favorites"}
            >
              <Heart size={29} />
              <b>{locale === "ar" ? "المفضلة" : "Favorites"}</b>
            </Link>
            <Link
              href={`/${locale}/account`}
              className="header-tool"
              aria-label={w.account}
            >
              <UserRound size={29} />
              <b>{locale === "ar" ? "حسابي" : "Account"}</b>
            </Link>
            <Language locale={locale} />
            <MobileNavigation locale={locale} brands={navBrands} />
          </div>
        </div>
      </header>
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
      <footer className={`footer ${responsive.footer}`}>
        <div className="cyan-newsletter">
          <div className="shell cyan-newsletter-inner">
            <BrandLogo
              className="newsletter-logo"
              src={media.logo?.url || "/images/mopc/logo-dark.png"}
              alt="MOPC"
            />
            <Newsletter locale={locale} />
          </div>
        </div>
        <div className="shell footer-grid">
          <div className={responsive.branding}>
            <Link className="logo" href={`/${locale}`}>
              <BrandLogo
                className="store-logo-image"
                src={media.logo?.url || "/images/mopc/logo-dark.png"}
                alt={locale === "ar" ? "MOPC — قطع غيار العربيات" : "MOPC"}
              />
              {locale === "ar" && (
                <span className="store-name-ar" lang="ar">
                  {"موبِك"}
                </span>
              )}
            </Link>
            <p>{w.footer}</p>
            {settings.contact?.[locale] && (
              <p className="prose">{settings.contact[locale]}</p>
            )}
          </div>
          <FooterGroup
            title={w.catalog}
            links={[
              [w.catalog, `/${locale}/catalog`],
              [w.compare, `/${locale}/compare`],
              [w.garage, `/${locale}/garage`],
              [w.request, `/${locale}/request-part`],
            ]}
          />
          <FooterGroup
            title={locale === "ar" ? "المساعدة" : "Help & information"}
            links={[
              [locale === "ar" ? "من نحن" : "About us", `/${locale}/about`],
              [
                locale === "ar" ? "تواصل معنا" : "Contact us",
                `/${locale}/contact`,
              ],
              [locale === "ar" ? "أسئلة شائعة" : "FAQs", `/${locale}/faq`],
              [locale === "ar" ? "أدلة شراء قطع الغيار" : "Buying guides", `/${locale}/guides`],
              [
                locale === "ar" ? "خريطة الموقع" : "Site map",
                `/${locale}/site-map`,
              ],
              [
                locale === "ar" ? "الكروت والتقسيط" : "Cards & installments",
                `/${locale}/installments`,
              ],
              [
                locale === "ar" ? "مصادر الصور" : "Image credits",
                `/${locale}/credits`,
              ],
            ]}
          />
          <FooterGroup
            title={locale === "ar" ? "السياسات" : "Policies"}
            links={[
              [
                locale === "ar" ? "الخصوصية" : "Privacy",
                `/${locale}/policies/privacy`,
              ],
              [
                locale === "ar" ? "الشروط" : "Terms",
                `/${locale}/policies/terms`,
              ],
              [
                locale === "ar" ? "الشحن" : "Shipping",
                `/${locale}/policies/shipping`,
              ],
              [
                locale === "ar" ? "الإرجاع" : "Returns",
                `/${locale}/policies/returns`,
              ],
              [
                locale === "ar" ? "الضمان" : "Warranty",
                `/${locale}/policies/warranty`,
              ],
            ]}
          />
        </div>
        <div className="shell footer-bottom">
          <span>
            © {new Date().getFullYear()} {locale === "ar" ? "MOPC" : "MOPC"}
          </span>
          <span>OPEL　/　MG　/　CHEVROLET　/　PEUGEOT　/　CITROËN</span>
          <a href="https://nineapps.online" rel="nofollow" style={{ color: "inherit", fontSize: "inherit", textDecoration: "underline", textUnderlineOffset: "3px" }}>{locale === "ar" ? "تطوير Nine Apps" : "Developed by Nine Apps"} ↗</a>
          <WebVitalsReporter locale={locale} showConsentUI={process.env.ANALYTICS_ENABLED !== "true"} />
        </div>
      </footer>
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
