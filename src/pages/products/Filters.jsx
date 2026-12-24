import "./Filters.css";
import { useLanguage } from "../../language";
import React, { useState } from "react";
import SearchInput from "../../components/common/SearchInput";
import { categoryOptions } from "../../categories";
import { unitOptions, unitLabel } from "./units";
import Dropdown from "../../components/common/Dropdown";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
export default function Filters({ categories, filters, units, manage, onChange }) {
  const { t, categoryName } = useLanguage();
  const [additionalOpen, setAdditionalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { options, format } = categoryOptions(categories, categoryName);
  const { query, category, unit } = filters;
  const activeFilterCount = [query.trim(), category, unit, filters.archived].filter(Boolean).length;
  function update(field) {
    return (value) => onChange({ ...filters, [field]: value, page: 1 });
  }
  return (
    <div className="filters">
      <button
        type="button"
        className="mobile-filter-toggle"
        aria-expanded={mobileFiltersOpen}
        aria-controls="mobile-filter-controls"
        onClick={() => setMobileFiltersOpen((open) => !open)}
      >
        <SlidersHorizontal aria-hidden="true" />
        {t("filters")}
        {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
        <ChevronDown
          aria-hidden="true"
          className={mobileFiltersOpen ? "is-open" : ""}
        />
      </button>
      <div
        className={`filter-controls ${mobileFiltersOpen ? "is-open" : ""}`}
        id="mobile-filter-controls"
      >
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
          searchable
          clearable
          onChange={update("category")}
        />
        <Dropdown
          label={t("sellingUnit")}
          all={t("allUnits")}
          value={unit}
          options={unitOptions(units)}
          format={(v) => unitLabel(v, t)}
          searchable
          clearable
          onChange={update("unit")}
        />
        {manage && (
          <div className="additional-filters">
            <button
              type="button"
              className="additional-filters-toggle"
              aria-expanded={additionalOpen}
              aria-controls="additional-filter-options"
              onClick={() => setAdditionalOpen((open) => !open)}
            >
              {t("additionalFilters")}
              <ChevronDown
                aria-hidden="true"
                className={additionalOpen ? "is-open" : ""}
              />
            </button>
            <div
              id="additional-filter-options"
              className="additional-filter-options"
              hidden={!additionalOpen}
            >
              <button
                type="button"
                className="archive-filter"
                aria-pressed={filters.archived}
                onClick={() => update("archived")(!filters.archived)}
              >
                {t(filters.archived ? "showActive" : "showArchived")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
