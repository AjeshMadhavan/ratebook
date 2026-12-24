import { useEffect, useState } from "react";
import { loadProducts, persistProducts, saveProduct } from "../../data";
import { localCategories, localCategory } from "../../categories";
import { sampleUnits, includeUnits } from "./units";
import { readOptions, readPage, writeProduct } from "../../backend/catalog";

export const emptyFilters = {
  query: "",
  category: "",
  unit: "",
  archived: false,
  page: 1,
};
const size = 10;

function localPage(products, filters) {
  const needle = filters.query.trim().normalize().toLowerCase();
  const matches = products.filter(
    (p) =>
      (p.is_active !== false) === !filters.archived &&
      (!filters.category || p.category_id === filters.category) &&
      (!filters.unit || p.history[0].unit === filters.unit) &&
      Object.values(p.translations).some((name) => name.normalize().toLowerCase().includes(needle))
  );
  const start = (filters.page - 1) * size;
  return { rows: matches.slice(start, start + size), total: matches.length };
}

export function useProducts(catalog) {
  const [local, setLocal] = useState(() => (catalog ? null : loadProducts().map(localCategory)));
  const [categories, setCategories] = useState(() => (catalog ? [] : localCategories(local)));
  const [units, setUnits] = useState(() =>
    catalog ? [] : local.flatMap((p) => p.history).reduce(includeUnits, sampleUnits)
  );
  const [filters, setFilters] = useState(emptyFilters);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);
  const [optionsState, setOptionsState] = useState(null);
  const refresh = () => setReload((n) => n + 1);
  useEffect(() => {
    if (!catalog) return;
    let current = true;
    readOptions()
      .then((options) => {
        if (current) {
          setCategories(options.categories);
          setUnits(options.units);
          setOptionsState({ reload });
        }
      })
      .catch(() => {
        if (current) setOptionsState({ reload, failed: true });
      });
    return () => {
      current = false;
    };
  }, [catalog, reload]);
  useEffect(() => {
    if (!catalog) return;
    const controller = new AbortController();
    readPage(filters, size, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) setResult({ ...page, filters, version, reload });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ failed: true, filters, version, reload });
      });
    return () => controller.abort();
  }, [filters, catalog, version, reload]);
  const current = local
    ? localPage(local, filters)
    : result?.filters === filters &&
        result.version === version &&
        result.reload === reload &&
        optionsState?.reload === reload
      ? result
      : null;
  const total = current?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(filters.page, pages);
  useEffect(() => {
    if (current?.total != null && page !== filters.page) setFilters({ ...filters, page });
  }, [filters, page, current?.total]);
  function cacheProduct(product) {
    setCategories((list) => [
      ...list.filter((c) => c.id !== product.category_id),
      { id: product.category_id, translations: product.category },
    ]);
    setUnits((list) => includeUnits(list, product.latest));
    setVersion((n) => n + 1);
  }
  async function save(product, fields) {
    if (catalog) {
      cacheProduct(await writeProduct(product, fields));
    } else {
      const next = saveProduct(local, product, fields);
      persistProducts(next);
      setLocal(next);
      setUnits((list) => includeUnits(list, next.find((row) => row.id === (product?.id ?? next[0].id)).history[0]));
      setCategories(localCategories(next));
    }
    if (!product) setFilters(emptyFilters);
  }
  return {
    categories,
    units,
    filters,
    setFilters,
    save,
    cacheProduct,
    listing: {
      rows: current?.rows ?? [],
      total,
      pages,
      page,
      start: (page - 1) * size,
      loading: !current,
      failed: current?.failed || optionsState?.failed,
      refresh,
    },
  };
}
