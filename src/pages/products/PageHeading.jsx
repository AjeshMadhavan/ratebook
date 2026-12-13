import "./PageHeading.css";
import { useLanguage } from "../../language";
import React from "react";
import { Plus, CalendarDays } from "lucide-react";

export default function PageHeading({ manage, onAdd, disabled }) {
  const { t, date } = useLanguage();
  return (
    <div className="line heading">
      <div>
        <h1>{manage ? t("manage") : t("priceDashboard")}</h1>
        <p>{manage ? t("manageHint") : t("dashboardHint")}</p>
      </div>
      {manage ? (
        <button
          className="primary"
          disabled={disabled}
          onClick={onAdd}
        >
          <Plus />
          {t("add")}
        </button>
      ) : (
        <span className="today">
          <CalendarDays />
          {date(Date.now())}
        </span>
      )}
    </div>
  );
}
