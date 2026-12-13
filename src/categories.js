// Sample categories only. Connected shops supply translations via shop_categories.
const sampleNames = {
  Grains: "தானியங்கள்",
  Oils: "எண்ணெய்கள்",
  Pulses: "பருப்பு வகைகள்",
  Flours: "மாவு வகைகள்",
  Dairy: "பால் பொருட்கள்",
  Vegetables: "காய்கறிகள்",
};
export function localCategory(product) {
  if (typeof product.category !== "string") return product;
  const en = product.category;
  return { ...product, category_id: en, category: { en, ta: sampleNames[en] || "" } };
}
export function localCategories(products) {
  return [...new Map(products.map((p) => [p.category_id, { id: p.category_id, translations: p.category }])).values()];
}
export function localCategoryFor(products, fields) {
  const names = { en: fields.category, ta: fields.categoryTa };
  const found = localCategories(products).find((c) =>
    ["en", "ta"].some((l) => names[l] && c.translations[l]?.toLowerCase() === names[l].toLowerCase())
  );
  if (found) {
    for (const l of ["en", "ta"]) {
      const existing = found.translations[l];
      if (existing && names[l] && existing.toLowerCase() !== names[l].toLowerCase())
        throw Object.assign(new Error("category"), { code: "PT422" });
      names[l] = existing || names[l];
    }
  }
  return { category_id: found?.id ?? crypto.randomUUID?.() ?? JSON.stringify(names), category: names };
}

export const NEW_CATEGORY = "new-category";
export function categoryOptions(categories, categoryName) {
  const labels = new Map(categories.map((c) => [c.id, categoryName(c.translations)]));
  return {
    options: [...labels.keys()].sort((a, b) => labels.get(a).localeCompare(labels.get(b))),
    format: (id) => labels.get(id),
  };
}
