import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { parseItemSheet } from "../src/lib/item-workbook";
import { prepareItemRows, resolveImportedCategory } from "../src/lib/prepare-item-import";

const categories = [
  { slug: "spare-parts", name: { ar: "قطع غيار", en: "Spare parts" } },
  { slug: "brakes", name: { ar: "أجزاء الفرامل", en: "Brakes" } },
  { slug: "oils-fluids", name: { ar: "زيوت و سوائل", en: "Oils & fluids" } },
  { slug: "filters", name: { ar: "فلاتر", en: "Filters" } },
];
test("Arabic category names resolve to actual existing category slugs", () => {
  assert.equal(resolveImportedCategory("أجزاء الفرامل", categories), "brakes");
  assert.equal(resolveImportedCategory("اجزاء الفرامل", categories), "brakes");
  assert.equal(resolveImportedCategory("زيوت و سوائل", categories), "oils-fluids");
  assert.equal(resolveImportedCategory("filters", categories), "filters");
  assert.equal(resolveImportedCategory("فلاتر", categories), "filters");
  assert.equal(resolveImportedCategory("غير معروف", categories), undefined);
});
test("Arabic category column is read rather than silently dropped", () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Products");
  sheet.addRow(["name_ar", "name_en", "item_brand", "sale_price", "part_number", "القسم"]);
  sheet.addRow(["طقم تيل", "Brake pads", "GM", 250, "PART-123", "أجزاء الفرامل"]);
  const rows = parseItemSheet(sheet);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category, "أجزاء الفرامل");
  const prepared = prepareItemRows(rows, [], [], categories);
  assert.equal(prepared[0].category, "brakes");
});
test("Excel category_ar is used when category column is blank, matching the uploaded file", () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Products");
  sheet.addRow(["name_ar", "name_en", "item_brand", "sale_price", "part_number", "category", "category_ar", "category_en"]);
  sheet.addRow(["مساعد", "", "GM", 250, "PART-512", "", "أجزاء الفرامل", "Brake Parts"]);
  const rows = parseItemSheet(sheet);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category, "أجزاء الفرامل");
  assert.equal(prepareItemRows(rows, [], [], categories)[0].category, "brakes");
});
test("Missing categories do not silently become spare-parts", () => {
  const base = {
    spreadsheet: true, sku: "TEST-1", name: { ar: "فلتر", en: "Filter" },
    manufacturer: "GM", partNumber: "123", specs: {},
    category: "", applications_input: [], family: "TEST-1",
  };
  assert.throws(
    () => prepareItemRows([base], [], [], categories),
    /missing category/i,
  );
  assert.throws(
    () => prepareItemRows([{ ...base, category: "Unknown section" }], [], [], categories),
    /unknown category/i,
  );
});
