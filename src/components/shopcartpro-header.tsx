import Link from "next/link";
import { Home, ShoppingBag, Tags, UserRound, Heart, ShoppingCart, CarFront } from "lucide-react";
import { SearchBox } from "./search";
import { CartCount } from "./cart-count";
import { MobileNavigation } from "./mobile-navigation";
import { Language } from "./shell-client-controls";
import { BrandLogo } from "./brand-logo";
import type { Locale } from "@/lib/catalog";
import styles from "./shopcartpro-header.module.css";

/** HeaderMenu + ClientHeader from reference layout, with MOPC links/search/cart. */
export function ShopCartProHeader({locale,home,logo,navBrands}:{
  locale:Locale;home:boolean;logo?:string;
  navBrands:{slug:string;name:string;ar:string}[];
}) {
  const ar=locale==="ar";
  return <header className={styles.header}>
    <div className={styles.inner}>
      <div className={styles.mobileMenu}><MobileNavigation locale={locale} brands={navBrands}/></div>
      <Link href={`/${locale}`} className={styles.logo} aria-label={ar?"MOPC الرئيسية":"MOPC home"}>
        <BrandLogo src={logo || "/images/mopc/logo-dark.png"} alt="MOPC"/>
      </Link>
      <nav className={styles.desktopNav} aria-label={ar?"التنقل الرئيسي":"Main navigation"}>
        <Link className={home?styles.active:undefined} href={`/${locale}`}><Home size={16}/>{ar?"الرئيسية":"Home"}</Link>
        <Link href={`/${locale}/catalog`}><ShoppingBag size={16}/>{ar?"المنتجات":"Shop"}</Link>
        <Link href={`/${locale}/offers`}><Tags size={16}/>{ar?"العروض":"Deals"}</Link>
        <details className={styles.menu}>
          <summary><CarFront size={16}/>{ar?"حسب الماركة":"By make"}</summary>
          <div className={styles.dropdown}>
            {navBrands.map(b=><Link href={`/${locale}/brands/${b.slug}`} key={b.slug}>{ar?b.ar:b.name}</Link>)}
          </div>
        </details>
      </nav>
      <div className={styles.search}><SearchBox locale={locale}/></div>
      <div className={styles.actions}>
        <Link className={styles.action} href={`/${locale}/cart`} aria-label={ar?"السلة":"Cart"}><span className={styles.cartIcon}><ShoppingCart size={23}/><CartCount/></span></Link>
        <Link className={styles.action} href={`/${locale}/favorites`} aria-label={ar?"المفضلة":"Favorites"}><Heart size={23}/></Link>
        <Link className={styles.action} href={`/${locale}/account`} aria-label={ar?"حسابي":"Account"}><UserRound size={23}/></Link>
        <span className={styles.language}><Language locale={locale}/></span>
      </div>
    </div>
  </header>;
}
