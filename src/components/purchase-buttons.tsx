"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Minus, ArrowUpRight } from "lucide-react";
import { addCartItem, type CartItem } from "@/lib/cart";
import { trackCommerceEvent } from "./commerce-funnel-tracker";
import type { Locale, Product } from "@/lib/catalog";
import { CarContext } from "@/lib/public-product";
import { t } from "@/lib/i18n";
export function PurchaseButtons({
  product,
  locale,
  label,
  quantity = 1,
  vehicle,
  context,
  compact = false,
  showAdd = true,
}: {
  product: Pick<Product, "id" | "orderable"> & Partial<Pick<Product, "name">>;
  locale: Locale;
  label?: string;
  quantity?: number;
  compact?: boolean;
  showAdd?: boolean;
  vehicle?: { make?: string; model?: string; year?: number };
  context?: CarContext;
}) {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const added = count > 0;
  useEffect(() => {
    const sync = () => {
      try {
        const rows = JSON.parse(localStorage.getItem("cart") ?? "[]");
        const line = Array.isArray(rows) ? rows.find((row: CartItem) => row?.id === product.id) : undefined;
        setCount(Number.isInteger(line?.qty) ? Math.max(0, Math.min(99, line.qty)) : 0);
      } catch { setCount(0); }
    };
    sync();
    window.addEventListener("store-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("store-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [product.id]);
  function decrease() {
    try {
      const rows: CartItem[] = JSON.parse(localStorage.getItem("cart") ?? "[]");
      if (!Array.isArray(rows)) throw new Error("Invalid cart");
      const next = rows.flatMap(row => row.id !== product.id ? [row] : row.qty > 1 ? [{...row, qty: row.qty - 1}] : []);
      localStorage.setItem("cart", JSON.stringify(next));
      window.dispatchEvent(new Event("store-change"));
      setError("");
    } catch { setError(w.cartStorageError); }
  }
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");
  const w = t(locale);
  // Product cards serialize a single locale label; other callers remain compatible.
  const productLabel = label ?? product.name?.[locale] ?? "";
  function purchase(buyNow: boolean) {
    if (!product.orderable || buying) return;
    try {
      setError("");
      const cartVehicle =
        vehicle ??
        (context
          ? { make: context.make, model: context.model, year: context.year }
          : undefined);
      addCartItem(product.id, quantity, buyNow, cartVehicle);
      trackCommerceEvent("add_to_cart", { product_id: product.id, quantity });
      if (buyNow) {
        setBuying(true);
        router.push(`/${locale}/checkout`);
      }
    } catch {
      setBuying(false);
      setError(w.cartStorageError);
    }
  }
  return (
    <div className="purchase-controls">
      <div className="purchase-buttons">
        {showAdd && (added ? (
          <div className="reference-cart-counter" role="group" aria-label={locale === "ar" ? "كمية المنتج في السلة" : "Quantity in cart"}>
            <button type="button" aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"} disabled={buying} onClick={decrease}><Minus size={16}/></button>
            <output aria-live="polite" key={count}>{count}</output>
            <button type="button" aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"} disabled={buying || !product.orderable || count >= 99} onClick={() => purchase(false)}><Plus size={16}/></button>
          </div>
        ) : (
          <button type="button" className="button purchase-add" disabled={!product.orderable || buying}
            aria-label={`${w.add}: ${productLabel}`} data-analytics="add_to_cart" data-productid={product.id} onClick={() => purchase(false)}>
            <ShoppingCart size={18} aria-hidden="true"/><span>{w.add}</span>
          </button>
        ))}
        {!compact && (
          <button
            type="button"
            className="button secondary purchase-buy"
            disabled={!product.orderable || buying}
            aria-label={`${buying ? w.openingCheckout : w.buyNow}: ${productLabel}`}
            onClick={() => purchase(true)}
          >
            <span>{buying ? w.openingCheckout : w.buyNow}</span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <span
        className={error ? "purchase-error" : "sr-only"}
        role="status"
        aria-live="polite"
      >
        {error || (added ? `${w.addedToCart}: ${productLabel}` : "")}
      </span>
    </div>
  );
}
