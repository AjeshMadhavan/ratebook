import { NEW_CATEGORY } from "../../categories.js";
import { OTHER } from "./units.js";
export function initialValues(product) {
  const latest = product?.latest ?? product?.history?.[0];
  return {
    en: product?.translations.en ?? "",
    ta: product?.translations.ta ?? "",
    categoryId: product?.category_id ?? "",
    category: "",
    categoryTa: "",
    bulk: String(latest?.bulk ?? ""),
    rate: String(latest?.rate ?? ""),
    qty: String(latest?.qty ?? ""),
    unit: latest?.unit ?? "kg",
    bulkUnit: latest?.bulkUnit ?? "kg",
    customUnit: "",
    customBulkUnit: "",
    active: String(product?.is_active !== false),
  };
}

export function validate(values, t) {
  const errors = {};
  if (!values.en.trim() && !values.ta.trim()) errors.en = errors.ta = t("requireName");
  if (!values.categoryId) errors.categoryId = t("chooseCategory");
  if (values.categoryId === NEW_CATEGORY && !values.category.trim() && !values.categoryTa.trim())
    errors.category = errors.categoryTa = t("requireCategory");
  for (const field of ["bulk", "rate", "qty"]) {
    const value = values[field];
    const valid = field === "qty" ? /^\d{0,11}(?:\.\d{1,3})?$/ : /^\d{0,12}(?:\.\d{1,2})?$/;
    if (!valid.test(value) || !(Number(value) > 0)) errors[field] = t(field === "qty" ? "validQty" : "validPrice");
  }
  for (const [field, custom] of [
    ["unit", "customUnit"],
    ["bulkUnit", "customBulkUnit"],
  ]) {
    const label = values[custom].trim();
    if (
      values[field] === OTHER &&
      (!label || label.includes("/") || label.toLowerCase() === "other" || label.length > 24)
    )
      errors[custom] = t("invalidUnit");
  }
  return errors;
}

export function payload(values, categories) {
  const names = categories.find((c) => c.id === values.categoryId)?.translations;
  const { en, ta, category, categoryTa, qty, bulk, rate, unit, bulkUnit, active } = values;
  const customUnit = unit === OTHER;
  const customBulkUnit = bulkUnit === OTHER;
  return {
    en: en.trim().normalize(),
    ta: ta.trim().normalize(),
    category: (names ? (names.en ?? "") : category).trim().normalize(),
    categoryTa: (names ? (names.ta ?? "") : categoryTa).trim().normalize(),
    bulk,
    qty,
    rate,
    active,
    customUnit,
    customBulkUnit,
    unit: customUnit ? values.customUnit.trim().normalize() : unit,
    bulkUnit: customBulkUnit ? values.customBulkUnit.trim().normalize() : bulkUnit,
  };
}
