import "./Filters.css";
import { useLanguage } from "../../language";
import React from "react";
import SearchInput from "../../components/common/SearchInput";
import { categoryOptions } from "../../categories";
import { unitOptions, unitLabel } from "./units";
import Dropdown from "../../components/common/Dropdown";
export default function Filters({ categories, filters, units, manage, onChange }) {
  const { t, categoryName } = useLanguage();
  const { options, format } = categoryOptions(categories, categoryName);
  const { query, category, unit } = filters;
  function update(field) {
    return (value) => onChange({ ...filters, [field]: value, page: 1 });
  }
  return (
    <div className="filters">
      <SearchInput
        query={query}
        onChange={onChange}
      />
      <Dropdown
        label={t("category")}
        all={t("allCategories")}
        value={category}
        options={options}
        format={format}
        onChange={update("category")}
      />
      <Dropdown
        label={t("sellingUnit")}
        all={t("allUnits")}
        value={unit}
        options={unitOptions(units)}
        format={(v) => unitLabel(v, t)}
        onChange={update("unit")}
      />
      {manage && (
        <button
          className="archive-filter"
          aria-pressed={filters.archived}
          onClick={() => update("archived")(!filters.archived)}
        >
          {t(filters.archived ? "showActive" : "showArchived")}
        </button>
      )}
    </div>
  );
}
