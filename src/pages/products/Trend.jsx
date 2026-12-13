import { unitLabel } from "./units";
import "./Trend.css";
import { useLanguage } from "../../language";
import React from "react";
import { money } from "../../format";
export default function Trend({ history }) {
  const { date, t } = useLanguage();
  const entries = [];
  for (const h of history) {
    if (h.unit !== history[0].unit) break;
    entries.push(h);
  }
  entries.reverse();
  const values = entries.map((h) => h.rate);
  const min = Math.min(...values),
    max = Math.max(...values);
  const width = 470,
    height = 100;
  const points = values.map((v, i) => [
    values.length === 1 ? width / 2 : 4 + (i * (width - 8)) / Math.max(1, values.length - 1),
    max === min ? height / 2 : height - 4 - ((v - min) / (max - min)) * (height - 8),
  ]);
  const diff = values.at(-1) - values.at(-2);
  const graph = (
    <svg
      className="large"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("sellingRate") + " ₹/" + unitLabel(history[0].unit, t) + ": " + values.join(", ")}
      color={diff > 0 ? "var(--accent)" : diff < 0 ? "#d56837" : "#8589a5"}
    >
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {points.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="3"
          fill="currentColor"
        >
          <title>
            {date(entries[i].date)} · {money(values[i])}
          </title>
        </circle>
      ))}
    </svg>
  );

  const ticks = max === min ? [min] : max - min < 0.02 ? [max, min] : [max, (max + min) / 2, min];
  const labels = [date(entries[0].date)];
  if (date(entries.at(-1).date) !== labels[0]) labels.push(date(entries.at(-1).date));
  return (
    <figure className="chart">
      <div className="rates">
        {ticks.map((rate) => (
          <span key={rate}>{money(rate)}</span>
        ))}
      </div>
      {graph}
      <figcaption>
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </figcaption>
    </figure>
  );
}
