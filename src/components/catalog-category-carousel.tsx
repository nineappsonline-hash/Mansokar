"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

export function CatalogCategoryCarousel({
  children,
  locale,
}: {
  children: ReactNode;
  locale: "ar" | "en";
}) {
  const trackRef = useRef<HTMLElement>(null);
  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const amount = Math.max(220, Math.round(track.clientWidth * 0.7));
    track.scrollBy({ left: direction * amount, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="catalog-category-carousel" dir={locale === "ar" ? "rtl" : "ltr"}>
      <button
        type="button"
        className="catalog-category-arrow catalog-category-arrow-right"
        aria-label={locale === "ar" ? "مرّر الأقسام لليمين" : "Scroll categories right"}
        onClick={() => scroll(1)}
      >
        <ArrowRight size={21} aria-hidden="true" />
      </button>
      <nav
        ref={trackRef}
        className="category-image-links"
        aria-label={locale === "ar" ? "تصفح حسب الفئة" : "Browse by category"}
      >
        {children}
      </nav>
      <button
        type="button"
        className="catalog-category-arrow catalog-category-arrow-left"
        aria-label={locale === "ar" ? "مرّر الأقسام لليسار" : "Scroll categories left"}
        onClick={() => scroll(-1)}
      >
        <ArrowLeft size={21} aria-hidden="true" />
      </button>
    </div>
  );
}
