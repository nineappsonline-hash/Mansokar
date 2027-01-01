import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demoProducts,
  demoFits,
  vehicles,
  fitmentLabel,
  normalize,
  priceCart,
} from "../src/lib/catalog";
import { assertDemoAllowed, adapterFor } from "../src/lib/payments";
import { validateImport, csvCell } from "../src/lib/importer";
test("shared product messages disclose only the selected buyer vehicle", () => {
  for (const id of ["opel-astra-2021-0", "peugeot-301-2021-0"]) {
    const v = vehicles.find((v) => v.id === id)!;
    assert.equal(demoFits("demo-1", id), true);
    const message = fitmentLabel(v, true, "en");
    assert.ok(message.includes(v.name.en));
    assert.ok(!message.includes(id.startsWith("opel") ? "Peugeot" : "Opel"));
  }
});
test("different engine is unconfirmed and unselected vehicle prompts selection", () => {
  assert.equal(demoFits("demo-1", "opel-astra-2021-1"), false);
  assert.match(
    fitmentLabel(
      vehicles.find((v) => v.id === "opel-astra-2021-1"),
      false,
      "en",
    ),
    /not confirmed/,
  );
  assert.equal(fitmentLabel(undefined, false, "en"), "");
});
test("Arabic and part-number normalization", () => {
  assert.equal(normalize("أَصْلِيّ ـ"), normalize("اصلي"));
  assert.equal(normalize("DEMO- PART / 1"), normalize("demopart1"));
});
test("integer pricing clamps discounts without reducing shipping", () => {
  const result = priceCart(
    [{ product: demoProducts[0], qty: 2 }],
    12500,
    999999,
  );
  assert.deepEqual(result, {
    subtotal: 110000,
    discount: 110000,
    shipping: 12500,
    total: 12500,
  });
  assert.throws(() => priceCart([{ product: demoProducts[0], qty: -1 }], 0));
});
test("production always rejects demo orders and provider adapter fails closed", () => {
  assert.throws(() => assertDemoAllowed(true, "production", "true"));
  assert.throws(() => assertDemoAllowed(true, "development", "false"));
  assert.doesNotThrow(() => assertDemoAllowed(false, "production", "false"));
  assert.throws(() => adapterFor());
});
test("bulk import reports row errors and duplicate SKU before mutation", () => {
  assert.equal(validateImport([demoProducts[0]]).valid, true);
  const bad = validateImport([
    { ...demoProducts[0], sale: -5 },
    demoProducts[0],
    demoProducts[0],
  ]);
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length > 0);
  assert.match(csvCell("=1+1"), /^"'/);
});
test("public demo projection has no costs or full compatibility matrix", () => {
  for (const p of demoProducts) {
    assert.equal("fitments" in p, false);
    assert.equal("cost" in p, false);
  }
});

test("public API errors identify localized fields and do not expose database internals", async () => {
  const { apiError } = await import("../src/lib/api-errors");
  const { z } = await import("zod");
  const result = z
    .object({ phone: z.string().min(11) })
    .safeParse({ phone: "" });
  assert.equal(result.success, false);
  if (!result.success)
    assert.match(apiError(result.error, "ar"), /رقم الموبايل/);
  assert.equal(
    apiError(Error("relation private.customer_accounts does not exist"), "en"),
    "Unable to complete the request. Check your details and try again.",
  );
  assert.match(apiError(Error("Invalid or expired coupon"), "ar"), /كود الخصم/);
});

test("empty imports have actionable file feedback and validation issues are readable", async () => {
  const { importFeedback } = await import("../src/lib/import-feedback");
  const result = validateImport([]);
  assert.equal(result.valid, false);
  assert.equal(result.errors[0].row, null);
  assert.match(result.errors[0].message, /No product rows found/);
  assert.ok(!importFeedback(result).includes('"row"'));
  assert.equal(
    importFeedback({
      errors: [{ row: 2, field: "sale_price", message: "Enter a price" }],
    }),
    "Item 2 · sale_price: Enter a price",
  );
});

test("admin inquiry quotes accept whole EGP, preserve zero and convert only once", async () => {
  const { inquiryUpdateInput } = await import("../src/lib/admin-input");
  const base = { id: "e343ca72-bbcc-4eec-a2fc-b3b553699b1c", status: "quoted" };
  assert.equal(
    inquiryUpdateInput.parse({ ...base, quoted_amount_egp: "1250" })
      .quoted_amount,
    125000,
  );
  assert.equal(
    inquiryUpdateInput.parse({ ...base, quoted_amount_egp: "0" }).quoted_amount,
    0,
  );
  assert.equal(
    inquiryUpdateInput.parse({ ...base, quoted_amount_egp: "" }).quoted_amount,
    undefined,
  );
  assert.equal(
    inquiryUpdateInput.parse({ ...base, quoted_amount: 125000 }).quoted_amount,
    125000,
  );
  assert.equal(
    inquiryUpdateInput.safeParse({ ...base, quoted_amount_egp: "12.5" })
      .success,
    false,
  );
  assert.equal(
    inquiryUpdateInput.safeParse({ ...base, quoted_amount_egp: "-10" }).success,
    false,
  );
});
test("coupon rules reject reversed schedules and percentages above 100", async () => {
  const { couponInput } = await import("../src/lib/admin-input");
  const coupon = {
    code: " test50 ",
    kind: "fixed",
    amount: 5000,
    starts_at: "2026-01-01T00:00:00.000Z",
    ends_at: "2026-02-01T00:00:00.000Z",
    max_redemptions: 10,
    per_customer_limit: 1,
    scope_category: null,
  };
  assert.equal(couponInput.parse(coupon).code, "TEST50");
  assert.equal(couponInput.parse(coupon).amount, 5000);
  assert.equal(
    couponInput.safeParse({ ...coupon, ends_at: coupon.starts_at }).success,
    false,
  );
  assert.equal(
    couponInput.safeParse({ ...coupon, kind: "percentage", amount: 101 })
      .success,
    false,
  );
  assert.equal(
    couponInput.safeParse({ ...coupon, kind: "percentage", amount: 100 })
      .success,
    true,
  );
});

test("saved coupon timestamps with a UTC offset remain editable", async () => {
  const { couponInput } = await import("../src/lib/admin-input");
  assert.equal(
    couponInput.safeParse({
      code: "EDIT50",
      kind: "fixed",
      amount: 5000,
      starts_at: "2026-01-01T00:00:00+00:00",
      ends_at: "2026-02-01T00:00:00+00:00",
      max_redemptions: 10,
      per_customer_limit: 1,
      scope_category: null,
    }).success,
    true,
  );
});


test("Buy now keeps the product in the persisted cart when checkout is abandoned", async () => {
  const { addCartItem, readCanonicalCart } = await import("../src/lib/cart");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(globalThis, "window", {
    configurable: true, value: { dispatchEvent: () => true },
  });
  try {
    addCartItem("test-buy-now-item", 1, true);
    assert.deepEqual(readCanonicalCart(), [{ id: "test-buy-now-item", qty: 1 }]);
    // Returning from checkout (without submitting an order) must not erase it.
    assert.deepEqual(JSON.parse(values.get("cart") || "[]"), [
      { id: "test-buy-now-item", qty: 1 },
    ]);
    // The Buy Now action should not duplicate an item already in the cart.
    addCartItem("test-buy-now-item", 1, true);
    assert.equal(readCanonicalCart()[0].qty, 1);
    const vehicle = { make: "opel", model: "astra-j", year: 2016 };
    addCartItem("test-buy-now-item", 2, true, vehicle);
    assert.deepEqual(readCanonicalCart()[0], { id: "test-buy-now-item", qty: 2, ...vehicle });
    addCartItem("test-buy-now-item", 3, false, vehicle);
    assert.equal(readCanonicalCart()[0].qty, 5);
    addCartItem("test-buy-now-item", 2, true, vehicle);
    assert.deepEqual(readCanonicalCart()[0], { id: "test-buy-now-item", qty: 5, ...vehicle });
  } finally {
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
