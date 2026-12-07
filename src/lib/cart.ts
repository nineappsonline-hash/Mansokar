import { canonicalProductId } from "./duplicate-product-aliases";

export type CartItem = {
  id: string;
  qty: number;
  make?: string;
  model?: string;
  year?: number;
};
/** Legacy carts may still contain duplicate IDs after catalog consolidation.
 * This is pure and works in both browser and server-side checkout.
 */
export function canonicalCartItems(items: CartItem[]): CartItem[] {
  const mapped = new Map<string, CartItem>();
  for (const item of items) {
    if (!item || typeof item.id !== "string" || !Number.isInteger(item.qty) ||
        item.qty < 1 || item.qty > 99) continue;
    const id = canonicalProductId(item.id);
    const old = mapped.get(id);
    if (old) {
      old.qty = Math.min(99, old.qty + item.qty);
      if (!old.make && item.make) old.make = item.make;
      if (!old.model && item.model) old.model = item.model;
      if (!old.year && item.year) old.year = item.year;
    } else {
      mapped.set(id, { ...item, id });
    }
  }
  return [...mapped.values()];
}

export function readCanonicalCart(): CartItem[] {
  if (typeof localStorage === "undefined") return [];
  let parsed: unknown;
  try { parsed = JSON.parse(localStorage.getItem("cart") || "[]"); }
  catch { return []; }
  const valid = canonicalCartItems(Array.isArray(parsed) ? parsed as CartItem[] : []);
  if (JSON.stringify(parsed) !== JSON.stringify(valid))
    localStorage.setItem("cart", JSON.stringify(valid));
  return valid;
}

/** Buy now ensures the chosen quantity is present without doubling an existing line. */
export function addCartItem(
  id: string,
  quantity = 1,
  ensureQuantity = false,
  vehicle?: { make?: string; model?: string; year?: number },
) {
  const qty = Math.max(1, Math.min(99, Math.trunc(quantity) || 1));
  const items = readCanonicalCart();
  id = canonicalProductId(id);
  const existing = items.find((item) => item.id === id);
  if (existing) {
    existing.qty = ensureQuantity
      ? Math.max(existing.qty, qty)
      : Math.min(99, existing.qty + qty);
    if (vehicle) {
      existing.make = vehicle.make ?? existing.make;
      existing.model = vehicle.model ?? existing.model;
      existing.year = vehicle.year ?? existing.year;
    }
  } else {
    items.push({ id, qty, ...vehicle });
  }
  localStorage.setItem("cart", JSON.stringify(items));
  window.dispatchEvent(new Event("store-change"));
  return items;
}
