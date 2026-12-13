import { categoryOptions, NEW_CATEGORY } from "../../categories";
import React from "react";
import { useLanguage } from "../../language";
import Dropdown from "../../components/common/Dropdown";
import TextField from "../../components/common/TextField";
export default function CategoryFields({ categories, values, set, errors }) {
  const { t, categoryName, isTamil } = useLanguage();
  const { options, format } = categoryOptions(categories, categoryName);
  return (
    <div className="category-fields">
      <label htmlFor="categoryId">{t("category")}</label>
      <Dropdown
        id="categoryId"
        label={t("category")}
        placeholder={t("chooseCategory")}
        value={values.categoryId}
        onChange={(v) => set("categoryId", v)}
        options={[...options, NEW_CATEGORY]}
        format={(id) => (id === NEW_CATEGORY ? t("newCategory") : format(id))}
        invalid={!!errors.categoryId}
        description={errors.categoryId ? "category-error" : undefined}
      />
      <small
        aria-hidden={!errors.categoryId}
        id="category-error"
        className="field-error"
      >
        {t("chooseCategory")}
      </small>
      {values.categoryId === NEW_CATEGORY && (
        <>
          <small>{t("categoryHelp")}</small>
          {(isTamil ? ["categoryTa", "category"] : ["category", "categoryTa"]).map((field) => (
            <TextField
              key={field}
              name={field}
              label={t(field === "category" ? "categoryEnglish" : "categoryTamil")}
              value={values[field]}
              set={set}
              error={errors[field]}
              message={t("requireCategory")}
            />
          ))}
        </>
      )}
    </div>
  );
}
