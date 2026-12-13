import React, { useContext, createContext, useState, useEffect } from "react";
import { date as formatDate } from "./format";
import english from "./locales/en.json";
import tamil from "./locales/ta.json";

const Language = createContext(null);
export const useLanguage = () => useContext(Language);
export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() =>
    document.cookie.split("; ").includes("ratebook_lang=ta") ? "ta" : "en"
  );
  const isTamil = language === "ta";
  const t = (key, params = {}) => {
    const text = (isTamil ? tamil : english)[key] ?? english[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, field) => params[field]);
  };
  const categoryName = (names) => names?.[language] || Object.values(names ?? {}).find(Boolean) || "—";
  const productName = (p) => categoryName(p.translations);
  const date = (value) => formatDate(value, isTamil ? "ta-IN" : "en-GB");
  function toggle() {
    const next = isTamil ? "en" : "ta";
    document.cookie = "ratebook_lang=" + next + "; Max-Age=31536000; Path=/; SameSite=Lax";
    setLanguage(next);
  }
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = (isTamil ? tamil : english).title;
  }, [language]);
  return (
    <Language.Provider value={{ categoryName, language, isTamil, t, toggle, productName, date }}>
      {children}
    </Language.Provider>
  );
}
