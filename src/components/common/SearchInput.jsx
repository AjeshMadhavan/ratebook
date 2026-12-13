import "./SearchInput.css";
import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import debounce from "lodash-es/debounce";
import { useLanguage } from "../../language";
export default function SearchInput({ query, onChange }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(query);
  const commit = useMemo(
    () => debounce((value) => onChange((prev) => ({ ...prev, query: value, page: 1 })), 300),
    [onChange]
  );
  useEffect(() => () => commit.cancel(), [commit]);
  useEffect(() => {
    setDraft(query);
  }, [query]);
  return (
    <div className="search">
      <Search aria-hidden />
      <input
        type="search"
        aria-label={t("search")}
        placeholder={t("searchPlaceholder")}
        value={draft}
        onChange={(event) => {
          const value = event.target.value;
          setDraft(value);
          commit(value);
          if (!value) commit.flush();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit.flush();
        }}
      />
    </div>
  );
}
