import React, { useMemo } from "react";
import { ChevronRight, Package, Pencil, ListRestart } from "lucide-react";
import { money } from "../../format";
import { useLanguage } from "../../language";
import { getProductIcon } from "../../ui/productIcons";
import { demo } from "../../backend/client";
import DataTable from "../../components/common/DataTable";
import Pagination from "../../components/common/Pagination";
import Filters from "./Filters";
import TableSkeleton from "./TableSkeleton";
import { unitLabel } from "./units";
import "./ProductList.css";

export default function ProductList({
  listing,
  categories,
  manage,
  canViewDetails,
  filters,
  units,
  onChange,
  onSelect,
  reset,
}) {
  const { t, productName, date, categoryName } = useLanguage();
  const { rows, total, pages, page, start, loading, failed, refresh } = listing;
  const columns = useMemo(
    () => [
      {
        id: "product",
        accessorFn: (product) => productName(product),
        header: t("product"),
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className="product-name">
              <i
                className="product-icon"
                aria-hidden="true"
              >
                {getProductIcon(product.id) || <Package />}
              </i>
              <span>
                {productName(product)}
                <small>{categoryName(product.category)}</small>
              </span>
            </div>
          );
        },
      },
      {
        id: "category",
        accessorFn: (product) => categoryName(product.category),
        header: t("category"),
        cell: ({ getValue }) => <span className="tag">{getValue()}</span>,
      },
      {
        id: "sellingRate",
        accessorFn: (product) => Number(product.current_selling_price),
        header: t("sellingRate"),
        cell: ({ row }) => {
          const product = row.original;
          const latest = product.latest ?? product.history?.[0];
          return (
            <>
              <strong>{money(product.current_selling_price)}</strong>
              {latest && "/" + unitLabel(latest.unit, t)}
              <small>{latest ? date(latest.date) : "—"}</small>
            </>
          );
        },
      },
      {
        id: "recordedOn",
        accessorFn: (product) => {
          const recordedAt = product.latest?.date ?? product.history?.[0]?.date;
          return recordedAt == null ? null : new Date(recordedAt).getTime();
        },
        header: t("recordedOn"),
        cell: ({ row }) => {
          const product = row.original;
          const latest = product.latest ?? product.history?.[0];
          return latest ? date(latest.date) : "—";
        },
      },
      {
        id: "action",
        enableSorting: false,
        header: "",
        cell: () => (manage ? <Pencil /> : canViewDetails ? <ChevronRight /> : null),
      },
    ],
    [canViewDetails, categoryName, date, manage, productName, t]
  );

  return (
    <section className="product-list">
      <Filters {...{ categories, filters, manage, units, onChange }} />
      <DataTable
        columns={columns}
        data={rows}
        initialSorting={[{ id: "recordedOn", desc: true }]}
        getRowId={(product) => String(product.id)}
        onRowClick={canViewDetails ? onSelect : undefined}
        ariaBusy={loading}
        ariaLabel={loading ? t("loading") : t("product")}
        loadingContent={<TableSkeleton />}
      />
      {!loading &&
        (failed ? (
          <button
            className="empty"
            onClick={refresh}
          >
            {t("loadError")} · {t("retry")}
          </button>
        ) : (
          <>
            {!total && !filters.archived && !filters.query && !filters.category && !filters.unit ? (
              <p className="empty">{t("noProducts")}</p>
            ) : (
              !total && (
                <div className="empty no-results">
                  <span>{t("empty")}</span>
                  <button
                    type="button"
                    className="primary"
                    onClick={reset}
                  >
                    <ListRestart aria-hidden="true" />
                    {t("clearFilters")}
                  </button>
                </div>
              )
            )}
            <Pagination
              page={page}
              pages={pages}
              total={total}
              start={start}
              count={rows.length}
              onChange={(page) => onChange({ ...filters, page })}
            />
          </>
        ))}
      {demo && <div className="bottom">{t("sample")}</div>}
    </section>
  );
}
