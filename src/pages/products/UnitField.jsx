import React from "react";
import { useLanguage } from "../../language";
import Dropdown from "../../components/common/Dropdown";
import { OTHER, unitLabel, unitOptions } from "./units";
import TextField from "../../components/common/TextField";
export default function UnitField({ bulk = false, units, values, set, errors }) {
  const { t } = useLanguage();
  const field = bulk ? "bulkUnit" : "unit";
  const custom = bulk ? "customBulkUnit" : "customUnit";
  const label = t(bulk ? "bulkUnit" : "sellingUnit");
  return (
    <div className="unit-field">
      <label htmlFor={field}>{label}</label>
      <Dropdown
        id={field}
        label={label}
        value={values[field]}
        options={[...unitOptions(units, bulk), OTHER]}
        onChange={(v) => set(field, v)}
        format={(code) => (code === OTHER ? t("other") : unitLabel(code, t))}
      />
      {values[field] === OTHER && (
        <TextField
          label={t(bulk ? "newBulkUnit" : "newSellingUnit")}
          name={custom}
          value={values[custom]}
          set={set}
          error={errors[custom]}
          message={t("invalidUnit")}
          maxLength={24}
        />
      )}
    </div>
  );
}
