import { StoreContactLinks } from "./store-contact-links";
import type { StoreSupport } from "@/lib/store-contact";
import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { Newsletter } from "./newsletter";
import { Mail, ShieldCheck, Truck, Headset } from "lucide-react";
import type { Locale } from "@/lib/catalog";
import styles from "./shopcartpro-footer.module.css";

/** ShopCartPro FooterTop / Footer / newsletter layout, localized for MOPC. */
export function ShopCartProFooter({locale,logo,contact,support,privacyControls}:{
  locale:Locale;logo?:string;contact?:string;support?:StoreSupport;privacyControls?:React.ReactNode;
}) {
  const ar=locale==="ar";
  const groups=[
    {title:ar?"تسوق قطع الغيار":"Shop",items:[
      [ar?"كل المنتجات":"All products",`/${locale}/catalog`],
      [ar?"العروض":"Offers",`/${locale}/offers`],
      [ar?"ماركات السيارات":"Car brands",`/${locale}#brands`],
      [ar?"مش لاقي قطعة؟":"Request a part",`/${locale}/request-part`],
    ]},
    {title:ar?"مساعدة ومعلومات":"Help & information",items:[
      [ar?"من نحن":"About us",`/${locale}/about`],
      [ar?"تواصل معنا":"Contact us",`/${locale}/contact`],
      [ar?"تتبع طلبك":"Track your order",`/${locale}/track-order`],
      [ar?"الأسئلة الشائعة":"FAQ",`/${locale}/faq`],
      [ar?"أدلة شراء قطع الغيار":"Buying guides",`/${locale}/guides`],
    ]},
    {title:ar?"سياسات المتجر":"Store policies",items:[
      [ar?"الشحن والتوصيل":"Shipping",`/${locale}/policies/shipping`],
      [ar?"الإرجاع":"Returns",`/${locale}/policies/returns`],
      [ar?"الضمان":"Warranty",`/${locale}/policies/warranty`],
      [ar?"الشروط والأحكام":"Terms & conditions",`/${locale}/policies/terms`],
    ]},
  ] as const;
  return <footer className={styles.footer} lang={locale} dir={ar?"rtl":"ltr"}>
    <div className={styles.top}>
      <div><Truck size={25}/><span>{ar?"توصيل لأي مكان في مصر":"Delivery anywhere in Egypt"}</span></div>
      <div><ShieldCheck size={25}/><span>{ar?"اختيار واضح للقطعة":"Clear fitment details"}</span></div>
      <div><Headset size={25}/><span>{ar?"تواصل معنا لأي استفسار":"Help finding your parts"}</span></div>
    </div>
    <div className={styles.columns}>
      <div className={styles.brand}>
        <Link href={`/${locale}`} className={styles.logo}><BrandLogo src={logo||"/images/mopc/logo-dark.png"} alt="MOPC"/></Link>
        <p>{ar?"قطع غيار عربيتك بتفاصيل واضحة واختيار أسهل.":"Car parts with clear information and an easier shopping experience."}</p>
        {contact && <p>{contact}</p>}
        <StoreContactLinks locale={locale} support={support} />
      </div>
      {groups.map((group,index)=><nav className={`${styles.group} ${index===2?styles.policyGroup:""}`} key={group.title} aria-label={group.title}>
        <h3>{group.title}</h3>
        {group.items.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}
      </nav>)}
      <div className={styles.newsletter}>
        <h3>{ar?"اشترك في عروضنا":"Newsletter"}</h3>
        <p>{ar?"اعرف أحدث العروض والمنتجات الجديدة.":"Get updates about offers and new products."}</p>
        <div className={styles.form}><Newsletter locale={locale}/></div>
        <Link href={`/${locale}/policies/privacy`} className={styles.privacy}><Mail size={14}/>{ar?"سياسة الخصوصية":"Privacy policy"}</Link>
      </div>
    </div>
    <div className={styles.bottom}>
      <span>© {new Date().getFullYear()} MOPC</span>
      <span>OPEL · MG · CHEVROLET · PEUGEOT · CITROËN</span>
      {privacyControls}
      <a href="https://nineapps.online" rel="nofollow">{ar?"تطوير Nine Apps":"Developed by Nine Apps"} ↗</a>
    </div>
  </footer>;
}
