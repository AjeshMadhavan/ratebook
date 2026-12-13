import { unitLabel } from "./units";
import "./Details.css";
import { useLanguage } from "../../language";
import React, { useEffect, useState } from "react";
import { readHistory } from "../../backend/catalog";
import { money } from "../../format";
import Trend from "./Trend";
export default function Details({ product }) {
  const { t, date } = useLanguage();
  const [history, setHistory] = useState(product.history);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (product.history) return;
    const controller = new AbortController();
    readHistory(product.id, controller.signal)
      .then((entries) => {
        if (!controller.signal.aborted) setHistory(entries);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [product, attempt]);
  if (failed)
    return (
      <div role="alert">
        {t("historyError")}
        <button
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          {t("retry")}
        </button>
      </div>
    );
  if (!history) return <p role="status">{t("loading")}</p>;
  if (!history.length) return <p>{t("noHistory")}</p>;
  const latest = history[0];
  return (
    <div className="product-details">
      <h2 aria-label={t("latest") + " " + money(latest.rate) + "/" + unitLabel(latest.unit, t)}>
        {money(latest.rate)}/{unitLabel(latest.unit, t)}
      </h2>
      <small>
        {t("sellingRate")} (₹/{unitLabel(latest.unit, t)}) · {t("currentUnit")}
      </small>
      <Trend history={history} />
      <h3>{t("history")}</h3>
      {history.map((h) => (
        <article key={h.id ?? h.date}>
          <strong>
            {money(h.rate)}/{unitLabel(h.unit, t)}
          </strong>
          <span>
            {date(h.date)} · {h.employee}
          </span>
          <small>
            {t("bulkPrice")} {money(h.bulk)} {h.qty && t("quantity", { qty: h.qty, unit: unitLabel(h.bulkUnit, t) })}
          </small>
        </article>
      ))}
    </div>
  );
}
