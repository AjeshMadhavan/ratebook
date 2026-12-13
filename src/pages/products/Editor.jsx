import "./Editor.css";
import React, { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useLanguage } from "../../language";
import TextField from "../../components/common/TextField";
import Dropdown from "../../components/common/Dropdown";
import CategoryFields from "./CategoryFields";
import UnitField from "./UnitField";
import { initialValues, payload, validate } from "./productForm";

export default function Editor({ saving, conflict, onReload, product, units, categories, onSave, close }) {
  const { t, isTamil } = useLanguage();
  const [values, setValues] = useState(() => initialValues(product));
  const [attempted, setAttempted] = useState(false);
  const errors = attempted ? validate(values, t) : {};
  const notice = useRef(null);
  useEffect(() => {
    if (conflict) notice.current.scrollIntoView({ block: "center" });
  }, [conflict]);
  function set(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }
  function submit(event) {
    event.preventDefault();
    if (conflict || saving) return;
    setAttempted(true);
    if (Object.keys(validate(values, t)).length) {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector("[aria-invalid=true]")?.focus());
      return;
    }
    onSave(payload(values, categories));
  }
  const field = (name, key, numeric = false) => (
    <TextField
      key={name}
      name={name}
      label={t(key)}
      value={values[name]}
      error={errors[name]}
      message={t(numeric ? (name === "qty" ? "validQty" : "validPrice") : "requireName")}
      set={set}
      {...(numeric
        ? {
            type: "number",
            required: true,
            inputMode: "decimal",
            min: name === "qty" ? ".001" : ".01",
            step: name === "qty" ? ".001" : ".01",
          }
        : { lang: name })}
    />
  );
  return (
    <form
      className="product-editor"
      onSubmit={submit}
      noValidate
      aria-busy={saving}
    >
      <fieldset disabled={saving}>
        <small>{t("requireName")}</small>
        {(isTamil ? ["ta", "en"] : ["en", "ta"]).map((lang) =>
          field(lang, lang === "en" ? "englishName" : "tamilName")
        )}
        <CategoryFields {...{ categories, values, set, errors }} />
        <h3>{t("priceInfo")}</h3>
        {field("bulk", "bulkPriceInput", true)}
        <div className="pair">
          {field("qty", "bulkQuantity", true)}
          <UnitField
            bulk
            {...{ units, values, set, errors }}
          />
        </div>
        <div className="pair">
          {field("rate", "rateInput", true)}
          <UnitField {...{ units, values, set, errors }} />
        </div>
        <details>
          <summary>{t("advanced")}</summary>
          <label htmlFor="active">{t("status")}</label>
          <Dropdown
            id="active"
            label={t("status")}
            value={values.active}
            onChange={(v) => set("active", v)}
            options={["true", "false"]}
            format={(v) => t(v === "true" ? "active" : "archived")}
          />
        </details>
        <p>{product ? t("editHint") : t("addHint")}</p>
        {conflict && (
          <div
            ref={notice}
            className="conflict"
            role="alert"
          >
            {t("conflict")}
            <button
              type="button"
              onClick={onReload}
            >
              {t("reloadProduct")}
            </button>
          </div>
        )}
      </fieldset>
      <footer>
        <button
          type="button"
          disabled={saving}
          onClick={close}
        >
          {t("cancel")}
        </button>
        <button
          type="submit"
          disabled={saving || conflict}
          className="primary"
        >
          {saving ? (
            <>
              <LoaderCircle
                className="spinner"
                aria-hidden
              />
              {t(conflict ? "loading" : "saving")}
            </>
          ) : (
            t(product ? "saveChanges" : "saveProduct")
          )}
        </button>
      </footer>
    </form>
  );
}
