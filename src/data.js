import { localCategoryFor } from "./categories";
const key = "ratebook.v2";
export const employee = "Ajesh";
const day = 86400000;
const samples = [
  [0, "Basmati Rice", "பாஸ்மதி அரிசி", "Grains", 2100, 25, [89, 91, 90, 94, 92, 95, 98]],
  [1, "Sunflower Oil", "சூரியகாந்தி எண்ணெய்", "Oils", 1900, 15, [152, 148, 150, 144, 147, 145, 142], "L"],
  [2, "Toor Dal", "துவரம் பருப்பு", "Pulses", 1250, 10, [130, 135, 132, 136, 134, 140, 140]],
  [3, "Whole Wheat Flour", "முழு கோதுமை மாவு", "Flours", 950, 25, [44, 46, 45, 47, 46, 47, 48]],
  [4, "Full Cream Milk", "முழுக் கொழுப்பு பால்", "Dairy", 600, 10, [66, 68, 68, 70, 70, 68, 68], "L"],
  [5, "Red Onion", "சிவப்பு வெங்காயம்", "Vegetables", 1200, 50, [42, 39, 35, 38, 34, 35, 32]],
  [6, "Tomato", "தக்காளி", "Vegetables", 500, 20, [22, 24, 28, 26, 32, 31, 36]],
  [7, "Coconut Oil", "தேங்காய் எண்ணெய்", "Oils", 2200, 10, [235, 240, 245, 240, 248, 252, 260], "L"],
  [8, "Potato", "உருளைக்கிழங்கு", "Vegetables", 450, 25, [26, 26, 25, 24, 26, 25, 24]],
].map(([id, name, nameTa, category, bulk, qty, rates, unit = "kg"]) => ({
  name,
  nameTa,
  category,
  id,
  history: rates
    .slice()
    .reverse()
    .map((rate, i) => ({
      bulk,
      qty,
      bulkUnit: unit,
      rate,
      unit,
      employee: i % 2 ? "Priya" : employee,
      date: Date.now() - (i * 3 + Math.floor(id / 3)) * day,
    })),
}));

export function saveProduct(products, product, fields) {
  const { bulk, qty, bulkUnit, rate, unit } = fields;
  const price = {
    bulk: Number(bulk),
    qty: qty ? Number(qty) : null,
    bulkUnit: qty ? bulkUnit : null,
    rate: Number(rate),
    unit,
  };
  const history = product?.history ?? [];
  const changed = Object.keys(price).some((k) => history[0]?.[k] !== price[k]);
  const next = {
    ...product,
    id: product?.id ?? crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-"),
    translations: {
      ...product?.translations,
      en: fields.en.trim().normalize(),
      ta: fields.ta.trim().normalize(),
    },
    current_selling_price: price.rate,
    ...localCategoryFor(products, fields),
    is_active: fields.active !== "false",
    history: changed ? [{ ...price, date: Date.now(), employee }, ...history] : history,
  };
  const rows = product ? products.map((p) => (p.id === product.id ? next : p)) : [next, ...products];
  return rows.map((p) => (p.category_id === next.category_id ? { ...p, category: next.category } : p));
}

// Join the stored tables once for rendering and cross-locale search.
export function loadProducts() {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored) {
    const names = new Map(stored.products.map((p) => [p.id, {}]));
    for (const { product_id, locale, name } of stored.product_translations) {
      names.get(product_id)[locale] = name;
    }
    return stored.products.map(({ icon, price, ...p }) => ({
      current_selling_price: p.current_selling_price ?? price ?? p.history[0].rate,
      ...p,
      translations: names.get(p.id),
    }));
  }
  const legacy = JSON.parse(localStorage.getItem("ratebook.v1")) ?? samples;
  return legacy.map(({ name, nameTa, icon, ...product }) => {
    const sample = samples.find((sample) => sample.id === product.id);
    const ta = nameTa ?? (sample?.name === name ? sample.nameTa : "");
    return {
      ...product,
      current_selling_price: product.history[0].rate,
      translations: { en: name, ta },
    };
  });
}

// Write the current price, history and names together in one storage update.
export function persistProducts(rows) {
  const products = [];
  const product_translations = [];
  for (const { translations, icon, ...product } of rows) {
    products.push(product);
    for (const [locale, name] of Object.entries(translations)) {
      if (name) product_translations.push({ product_id: product.id, locale, name });
    }
  }
  localStorage.setItem(key, JSON.stringify({ products, product_translations }));
}
