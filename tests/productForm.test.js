import test from "node:test";
import assert from "node:assert/strict";
import { initialValues, payload, validate } from "../src/pages/products/productForm.js";
import { OTHER, includeUnits, sampleUnits, unitOptions } from "../src/pages/products/units.js";
import { NEW_CATEGORY } from "../src/categories.js";

const t = (k) => k;
const categories = [{ id: "milk", translations: { en: "Dairy", ta: "பால் பொருட்கள்" } }];
test("initial form flags each missing field and defaults to active and kg", () => {
  const values = initialValues();
  assert.equal(values.active, "true");
  assert.equal(values.unit, "kg");
  assert.deepEqual(Object.keys(validate(values, t)).sort(), ["bulk", "categoryId", "en", "qty", "rate", "ta"]);
});
test("predefined categories carry both translations and a required bulk quantity", () => {
  const values = {
    ...initialValues(),
    ta: "பால்",
    categoryId: "milk",
    bulk: "270",
    qty: "5",
    rate: "59",
    bulkUnit: "box",
  };
  assert.deepEqual(validate(values, t), {});
  const fields = payload(values, categories);
  assert.equal(fields.category, "Dairy");
  assert.equal(fields.categoryTa, "பால் பொருட்கள்");
  assert.equal(fields.bulkUnit, "box");
});
test("new category and units validate before submission", () => {
  const values = {
    ...initialValues(),
    en: "Flowers",
    categoryId: NEW_CATEGORY,
    bulk: "100",
    rate: "22",
    unit: OTHER,
    bulkUnit: OTHER,
  };
  assert.equal(validate(values, t).category, "requireCategory");
  assert.equal(validate(values, t).customUnit, "invalidUnit");
  assert.equal(validate(values, t).qty, "validQty");
  Object.assign(values, { categoryTa: "பூக்கள்", customUnit: "bunch", qty: "10", customBulkUnit: "tray" });
  assert.deepEqual(validate(values, t), {});
  const fields = payload(values, []);
  assert.equal(fields.unit, "bunch");
  assert.equal(fields.bulkUnit, "tray");
  const units = includeUnits(sampleUnits, fields);
  assert(unitOptions(units, true).includes("tray"));
  assert(!unitOptions(units).includes("tray"));
  assert(unitOptions(units).includes("bunch"));
});

test("older products require a valid quantity on edit", () => {
  const values = initialValues({
    translations: { en: "Rice" },
    category_id: "grains",
    latest: { rate: 55, bulk: 150, unit: "kg", qty: null },
  });
  for (const qty of ["", "0", "-1", "0.0001"]) {
    assert.equal(validate({ ...values, qty }, t).qty, "validQty");
  }
  assert.deepEqual(validate({ ...values, qty: "0.001" }, t), {});
});
