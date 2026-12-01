import assert from "node:assert/strict";
import { test } from "node:test";
import { orderItemVehicles } from "../src/lib/order-item-details";

const catalog = {
  brands: [{ slug: "opel", name: "Opel", ar: "أوبل" }],
  models: [
    {
      id: "astra-j",
      brand: "opel",
      slug: "astra-j",
      name: { ar: "أسترا J", en: "Astra J" },
    },
  ],
};
const snapshot = { name: { ar: "قطعة", en: "Part" }, price: 10000 };

test("the purchased vehicle takes precedence over current compatibility years", () => {
  const rows = orderItemVehicles(
    { ...snapshot, vehicle: { model_id: "astra-j", year: 2014 } },
    { "car_years:astra-j": "2018,2019" },
    catalog,
    "ar",
  );
  assert.deepEqual(rows, [
    { id: "astra-j", name: "أوبل أسترا J", years: "2014" },
  ]);
});

test("orders without a selected vehicle show product brands, models, and year ranges", () => {
  assert.deepEqual(
    orderItemVehicles(
      snapshot,
      { "car_years:astra-j": "2012,2013,2014,2018" },
      catalog,
      "en",
    ),
    [{ id: "astra-j", name: "Opel Astra J", years: "2012–2014, 2018" }],
  );
});

test("missing compatibility never invents vehicle details", () => {
  assert.deepEqual(orderItemVehicles(snapshot, {}, catalog, "ar"), []);
  assert.deepEqual(
    orderItemVehicles(
      { ...snapshot, vehicle: { model_id: "deleted-model", year: 2014 } },
      {},
      catalog,
      "ar",
    ),
    [],
  );
});
