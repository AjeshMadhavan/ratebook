import { unitLabel } from "./units";
import TableSkeleton from "./TableSkeleton";
import { demo } from "../../backend/client";
import { getProductIcon } from "../../ui/productIcons";
import "./ProductList.css";
import { useLanguage } from "../../language";
import React from "react";
import { ChevronRight, Package, Pencil, ListRestart } from "lucide-react";
import { money } from "../../format";

import Pagination from "../../components/common/Pagination";
import Filters from "./Filters";
function ProductRow({ product, manage, onSelect }) {
  const { t, productName, date, categoryName } = useLanguage();
  const { category } = product;
  const h = product.latest ?? product.history?.[0];
  return (
    <tr onClick={() => onSelect(product)}>
      <td>
        <button>
          <i
            className="product-icon"
            aria-hidden="true"
          >
            {getProductIcon(product.id) || <Package />}
          </i>
          <span>
            {productName(product)}
            <small>{categoryName(category)}</small>
          </span>
        </button>
      </td>
      <td>
        <span className="tag">{categoryName(category)}</span>
      </td>
      <td>
        <strong>{money(product.current_selling_price)}</strong>
        {h && "/" + unitLabel(h.unit, t)}
        <small>{h ? date(h.date) : "—"}</small>
      </td>

      <td>{h ? date(h.date) : "—"}</td>
      <td>{manage ? <Pencil /> : <ChevronRight />}</td>
    </tr>
  );
}
export default function ProductList({ listing, categories, manage, filters, units, onChange, onSelect, reset }) {
  const { t } = useLanguage();
  const { rows, total, pages, page, start, loading, failed, refresh } = listing;
  return (
    <section className="product-list">
      <Filters {...{ categories, filters, manage, units, onChange }} />
      <table
        aria-busy={loading}
        aria-label={loading ? t("loading") : t("product")}
      >
        <thead>
          <tr>
            <th>{t("product")}</th>
            <th>{t("category")}</th>
            <th>{t("sellingRate")}</th>
            <th>{t("recordedOn")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton />
          ) : (
            rows.map((product) => (
              <ProductRow
                key={product.id}
                {...{ product, manage, onSelect }}
              />
            ))
          )}
        </tbody>
      </table>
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
