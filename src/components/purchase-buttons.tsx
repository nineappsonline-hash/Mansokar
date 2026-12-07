"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Check, ArrowUpRight, Plus } from "lucide-react";
import { addCartItem } from "@/lib/cart";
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
  const [added, setAdded] = useState(false);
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
      } else setAdded(true);
    } catch {
      setBuying(false);
      setError(w.cartStorageError);
    }
  }
  return (
    <div className="purchase-controls">
      <div className="purchase-buttons">
        {showAdd && <button
          type="button"
          className="button purchase-add"
          disabled={!product.orderable || buying}
          aria-label={`${added ? w.addedToCart : w.add}: ${productLabel}`}
          data-analytics="add_to_cart"
          data-productid={product.id}
          onClick={() => purchase(false)}
        >
          {added ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            compact ? (
              <span className="cart-plus-icon" aria-hidden="true">
                <ShoppingCart size={20} strokeWidth={2.1} />
                <Plus className="cart-plus-sign" size={11} strokeWidth={3.3} />
              </span>
            ) : <ShoppingCart size={18} aria-hidden="true" />
          )}
          <span>{added ? w.addedToCart : w.add}</span>
        </button>}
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
