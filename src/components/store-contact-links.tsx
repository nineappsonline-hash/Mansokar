import { cleanStoreSupport, type StoreSupport } from "@/lib/store-contact";
import type { Locale } from "@/lib/catalog";
import { Phone, Mail, MessageCircle, ExternalLink } from "lucide-react";
import styles from "./store-contact-links.module.css";
export function StoreContactLinks({ locale, support }: {locale: Locale; support?: StoreSupport}) {
  const ar = locale === "ar";
  const s = cleanStoreSupport(support);
  if (!Object.values(s).some(Boolean)) return null;
  return <nav className={styles.links} aria-label={ar ? "قنوات التواصل الرسمية" : "Official contact channels"}>
    {s.phone && <a href={`tel:${s.phone}`}><Phone size={16} aria-hidden="true"/><span dir="ltr">{s.phone}</span></a>}
    {s.whatsapp && <a href={`https://wa.me/${s.whatsapp.slice(1)}`} rel="noreferrer"><MessageCircle size={16} aria-hidden="true"/>WhatsApp</a>}
    {s.email && <a href={`mailto:${s.email}`}><Mail size={16} aria-hidden="true"/><span dir="ltr">{s.email}</span></a>}
    {s.facebook && <a href={s.facebook} rel="noreferrer"><ExternalLink size={16} aria-hidden="true"/>Facebook</a>}
    {s.instagram && <a href={s.instagram} rel="noreferrer"><ExternalLink size={16} aria-hidden="true"/>Instagram</a>}
  </nav>
}
