import React, { useEffect, useState } from "react";
import { Palette, RotateCcw } from "lucide-react";
import * as Popover from "@radix-ui/react-popover";
import { useLanguage } from "../../language";
import "./ThemePicker.css";

const palettes = [
  { id: "sapphire", label: "themeSapphire", start: "#102a56", end: "#2563eb" },
  { id: "indigo", label: "themeIndigo", start: "#252452", end: "#5045bf" },
  { id: "violet", label: "themeViolet", start: "#312e81", end: "#7c3aed" },
  { id: "rose", label: "themeRose", start: "#4c0519", end: "#e11d48" },
  { id: "ocean", label: "themeOcean", start: "#082f49", end: "#0891b2" },
];

const initialColors = palettes[0];
const colorValue = /^#[\da-f]{6}$/i;

function readSavedColors() {
  try {
    const saved = JSON.parse(localStorage.getItem("ratebook_theme"));
    if (colorValue.test(saved?.start) && colorValue.test(saved?.end)) {
      const isPreviouslySavedDefault =
        saved.version !== 2 && saved.id === "indigo" && saved.start === "#252452" && saved.end === "#5045bf";
      if (isPreviouslySavedDefault) return initialColors;

      const id = palettes.some((palette) => palette.id === saved.id) ? saved.id : "custom";
      return { id, start: saved.start, end: saved.end };
    }
  } catch {
    // Use the default palette when storage is unavailable or invalid.
  }
  return initialColors;
}

function applyColors(colors) {
  const style = document.documentElement.style;
  style.setProperty("--nav", colors.start);
  style.setProperty("--nav-end", colors.end);
  style.setProperty("--accent", colors.end);
  style.setProperty("--accent-hover", `color-mix(in srgb, ${colors.end} 82%, black)`);
  style.setProperty("--nav-selected", `color-mix(in srgb, ${colors.start} 55%, ${colors.end})`);
  style.setProperty("--highlight", `color-mix(in srgb, ${colors.end} 32%, white)`);
  style.setProperty("--tint", `color-mix(in srgb, ${colors.end} 9%, white)`);
}

export default function ThemePicker() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [colors, setColors] = useState(readSavedColors);

  useEffect(() => {
    applyColors(colors);
    try {
      localStorage.setItem("ratebook_theme", JSON.stringify({ ...colors, version: 2 }));
    } catch {
      // Keep the current selection for this session if storage is unavailable.
    }
  }, [colors]);

  function reset() {
    setColors(initialColors);
  }

  return (
    <div className="theme-picker">
      <Popover.Root
        open={open}
        onOpenChange={setOpen}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            className="theme-picker__toggle"
            aria-label={t(open ? "closeThemePreview" : "openThemePreview")}
          >
            <Palette aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className="theme-picker__panel"
            aria-labelledby="theme-picker-title"
            side="bottom"
            align="end"
            sideOffset={8}
            collisionPadding={12}
          >
            <div className="theme-picker__heading">
              <strong id="theme-picker-title">{t("themePreview")}</strong>
              <button
                type="button"
                className="theme-picker__reset"
                onClick={reset}
                aria-label={t("themeReset")}
                title={t("themeReset")}
              >
                <RotateCcw aria-hidden="true" />
              </button>
            </div>
            <p>{t("themeSaved")}</p>
            <div
              className="theme-picker__palettes"
              role="radiogroup"
              aria-label={t("themePresets")}
            >
              {palettes.map((palette) => (
                <button
                  key={palette.id}
                  type="button"
                  className="theme-picker__option"
                  role="radio"
                  aria-checked={colors.id === palette.id}
                  onClick={() => setColors(palette)}
                >
                  <span
                    className="theme-picker__swatch"
                    style={{ "--swatch-start": palette.start, "--swatch-end": palette.end }}
                    aria-hidden="true"
                  />
                  <span>{t(palette.label)}</span>
                </button>
              ))}
            </div>
            <fieldset className="theme-picker__custom">
              <legend>{t("themeCustom")}</legend>
              <label>
                {t("themeStart")}
                <input
                  type="color"
                  value={colors.start}
                  onChange={(event) => setColors({ ...colors, id: "custom", start: event.target.value })}
                />
              </label>
              <label>
                {t("themeEnd")}
                <input
                  type="color"
                  value={colors.end}
                  onChange={(event) => setColors({ ...colors, id: "custom", end: event.target.value })}
                />
              </label>
            </fieldset>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
