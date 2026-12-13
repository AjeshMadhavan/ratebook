import "./Pagination.css";
import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "../../language";
export default function Pagination({ page, pages, total, start, count, onChange }) {
  const { t } = useLanguage();
  if (!total) return null;
  return (
    <div className="pagination">
      <span aria-live="polite">{t("range", { first: start + 1, last: start + count, total })}</span>
      <div className="line">
        <button
          disabled={page === 1}
          aria-label={t("previous")}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft />
        </button>
        <span>{t("page", { page, pages })}</span>
        <button
          disabled={page === pages}
          aria-label={t("next")}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
