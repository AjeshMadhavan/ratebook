import "./Dropdown.css";
import React from "react";
import * as Select from "@radix-ui/react-select";
import ReactSelect, { components as ReactSelectComponents } from "react-select";
import { ChevronDown, Check, X } from "lucide-react";
import { useLanguage } from "../../language";

function ClearIndicator(props) {
  return (
    <ReactSelectComponents.ClearIndicator {...props}>
      <X
        aria-hidden="true"
        size={16}
      />
    </ReactSelectComponents.ClearIndicator>
  );
}

const searchableSelectStyles = {
  control: (base, state) => ({
    ...base,
    borderColor: state.isFocused ? "var(--accent)" : "var(--border)",
    borderRadius: "8px",
    backgroundColor: "white",
    boxShadow: state.isFocused ? "0 0 0 1px var(--accent)" : "none",
    cursor: "text",
    "&:hover": { borderColor: "var(--accent)" },
  }),
  valueContainer: (base) => ({ ...base, minWidth: 0, padding: "8px 12px" }),
  input: (base) => ({ ...base, margin: 0, padding: 0, color: "var(--ink)", fontSize: "16px" }),
  placeholder: (base) => ({ ...base, margin: 0, color: "var(--muted)", whiteSpace: "nowrap" }),
  singleValue: (base) => ({ ...base, color: "var(--ink)" }),
  clearIndicator: (base) => ({ ...base, padding: "8px 4px", color: "var(--muted)" }),
  dropdownIndicator: (base) => ({ ...base, padding: "8px", color: "var(--ink)" }),
  indicatorSeparator: () => ({ display: "none" }),
  menuPortal: (base) => ({ ...base, zIndex: 10000 }),
  menu: (base) => ({
    ...base,
    marginTop: "4px",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    backgroundColor: "white",
    boxShadow: "0 6px 20px #23245320",
    overflow: "hidden",
  }),
  menuList: (base) => ({ ...base, maxHeight: "min(340px, 60vh)", padding: 0 }),
  option: (base, state) => ({
    ...base,
    minHeight: "46px",
    padding: "12px",
    backgroundColor: state.isFocused ? "var(--tint)" : "white",
    color: state.isSelected ? "var(--accent)" : "var(--ink)",
    fontWeight: state.isSelected ? 600 : 400,
    cursor: "pointer",
    "&:active": { backgroundColor: "var(--tint)" },
  }),
};

export default function Dropdown({
  label,
  all,
  placeholder,
  options,
  value,
  onChange,
  format = (v) => v,
  invalid,
  description,
  id,
  searchable = false,
  clearable = false,
}) {
  const { t } = useLanguage();
  const choices = all
    ? [{ value: "", label: all }, ...options.map((option) => ({ value: option, label: format(option) }))]
    : [];

  if (searchable) {
    const filterOptions = all ? choices : options.map((option) => ({ value: option, label: format(option) }));
    const selected = value ? (filterOptions.find((option) => option.value === value) ?? null) : null;
    return (
      <ReactSelect
        className="filter-select"
        classNamePrefix="filter-select"
        inputId={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={description}
        options={filterOptions}
        value={selected}
        onChange={(option) => onChange(option?.value ?? "")}
        placeholder={all ?? placeholder}
        isSearchable
        isClearable={clearable}
        closeMenuOnSelect
        menuPortalTarget={document.body}
        menuPosition="fixed"
        components={{ ClearIndicator }}
        noOptionsMessage={() => t("noMatchingOptions")}
        styles={searchableSelectStyles}
      />
    );
  }

  return (
    <Select.Root
      value={value ? "item:" + value : all ? "all" : ""}
      onValueChange={(v) => onChange(v === "all" ? "" : v.slice(5))}
    >
      <Select.Trigger
        id={id}
        type="button"
        className="filter-trigger"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={description}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="filter-menu"
          position="popper"
          sideOffset={4}
          collisionPadding={8}
        >
          <Select.ScrollUpButton className="scroll-up">
            <ChevronDown />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {(all ? ["", ...options] : options).map((option) => (
              <Select.Item
                key={option}
                value={option ? "item:" + option : "all"}
                className="filter-option"
              >
                <Select.ItemText>{option ? format(option) : all}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="scroll-down">
            <ChevronDown />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
