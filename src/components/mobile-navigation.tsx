"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CarFront,
  ChevronDown,
  Home,
  Menu,
  ShoppingBag,
  Tags,
  UserRound,
  X,
} from "lucide-react";
import type { Locale } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import styles from "./mobile-navigation.module.css";

export function MobileNavigation({
  locale,
  brands,
}: {
  locale: Locale;
  brands: { slug: string; name: string; ar: string }[];
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const w = t(locale);
  const ar = locale === "ar";
  useEffect(() => {
    if (!open) { if (sheet.current?.open) sheet.current.close(); return; }
    if (!sheet.current?.open) sheet.current?.showModal();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={root} className={styles.root}>
      <button
        ref={button}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={id}
        aria-label={
          open
            ? ar
              ? "إغلاق القائمة"
              : "Close menu"
            : ar
              ? "فتح القائمة"
              : "Open menu"
        }
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={23} /> : <Menu size={23} />}
      </button>
      <dialog ref={sheet} className={styles.sheet} onCancel={() => setOpen(false)} onClose={() => { setOpen(false); button.current?.focus(); }} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }} aria-label={ar ? "القائمة" : "Menu"}>
      <nav
        id={id}
        className={styles.panel}
        hidden={!open}
        aria-label={ar ? "قائمة الهاتف" : "Mobile navigation"}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        <div className={styles.sheetHeading}><span>{ar ? "تصفح المتجر" : "Browse store"}</span><button type="button" onClick={() => setOpen(false)} aria-label={ar ? "إغلاق" : "Close"}><X size={20}/></button></div>
        <div className={styles.links}>
          <Link href={`/${locale}`}>
            <Home size={19} />
            {ar ? "الرئيسية" : "Home"}
          </Link>
          <Link href={`/${locale}/catalog`}>
            <ShoppingBag size={19} />
            {w.catalog}
          </Link>
          <details className={styles.brands}>
            <summary>
              <CarFront size={19} />
              <span>{ar ? "تصفح حسب الماركة" : "Shop by make"}</span>
              <ChevronDown size={16} />
            </summary>
            <div>
              {brands.map((b) => (
                <Link key={b.slug} href={`/${locale}/brands/${b.slug}`}>
                  {ar ? b.ar : b.name}
                </Link>
              ))}
            </div>
          </details>
          <Link href={`/${locale}/offers`}>
            <Tags size={19} />
            {w.offers}
          </Link>
          <Link href={`/${locale}/account`}>
            <UserRound size={19} />
            {ar ? "حسابي" : "My account"}
          </Link>
          <Link href={`/${locale}/guides`}>
            <BookOpen size={19} />
            {w.guides}
          </Link>
        </div>
      </nav>
      </dialog>
    </div>
  );
}
