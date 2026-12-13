import { client } from "./client";

const columns = "id,category_id,category,current_selling_price,revision,translations,latest,is_active";
export async function readStaff() {
  const { data: staff, error } = await client.from("shop_staff").select("display_name,role").maybeSingle();
  if (error) throw error;
  if (!staff) throw new Error("noAccess");
  return staff;
}

export async function readOptions() {
  const { data: units, error: unitError } = await client
    .from("measurement_units")
    .select("code,selling_allowed")
    .order("code", { ascending: false });
  if (unitError) throw unitError;
  const categories = [];
  while (true) {
    const { data, error } = await client
      .from("shop_categories")
      .select("id,translations")
      .order("id")
      .range(categories.length, categories.length + 199);
    if (error) throw error;
    categories.push(...data);
    if (data.length < 200) break;
  }
  return { units, categories };
}

export async function readPage(filters, size, signal) {
  const start = (filters.page - 1) * size;
  const { data, error } = await client
    .rpc("search_products", {
      search_text: filters.query.trim().normalize(),
      category_filter: filters.category || null,
      unit_filter: filters.unit || null,
      active_filter: !filters.archived,
      page_start: start,
      page_size: size,
    })
    .abortSignal(signal);
  if (error) throw error;
  return data;
}

export async function writeProduct(product, fields) {
  const { data, error } = await client.rpc("save_product", {
    product_id_input: product?.id ?? null,
    expected_revision: product?.revision ?? null,
    fields,
  });
  if (error) throw error;
  return data;
}
export async function readProduct(id) {
  const { data, error } = await client.from("shop_catalog").select(columns).eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function readHistory(productId, signal) {
  const entries = [];
  while (true) {
    const { data, error } = await client
      .rpc("product_history", { target_id: productId, before_id: entries.at(-1)?.id ?? null })
      .order("id", { ascending: false })
      .abortSignal(signal);
    if (error) throw error;
    entries.push(...data);
    if (data.length < 200) return entries;
  }
}
