import "./Header.css";
import IconAction from "./IconAction";
import { useLanguage } from "../../language";
import React from "react";
import * as Toggle from "@radix-ui/react-toggle-group";
import { LogOut, RefreshCw, ShoppingBasket, LayoutDashboard, Package } from "lucide-react";
import { employee } from "../../data";
import ThemePicker from "./ThemePicker";
export default function Header({ staff, onRefresh, onLogout, manage, canManage = true, onNavigate }) {
  const { t, isTamil, toggle } = useLanguage();
  const languageActionLabel = isTamil ? t("switchToEnglish") : t("switchToTamil");
  return (
    <header className="shop-header">
      <div className="wrap">
        <b>
          <ShoppingBasket />
          Ratebook
        </b>
        <Toggle.Root
          type="single"
          asChild
          value={manage && canManage ? "manage" : "dashboard"}
          onValueChange={(v) => v && onNavigate(v === "manage")}
        >
          <nav aria-label={t("views")}>
            <Toggle.Item value="dashboard">
              <LayoutDashboard />
              {t("dashboard")}
            </Toggle.Item>
            {canManage && (
              <Toggle.Item value="manage">
                <Package />
                {t("manage")}
              </Toggle.Item>
            )}
          </nav>
        </Toggle.Root>
        <div className="header-actions">
          <button
            className="language"
            onClick={toggle}
            lang={isTamil ? "ta" : "en"}
            aria-label={languageActionLabel}
            title={languageActionLabel}
          >
            {t("languageShort")}
          </button>
          <ThemePicker />
          {staff && (
            <>
              <IconAction
                label={t("refresh")}
                onClick={onRefresh}
              >
                <RefreshCw />
              </IconAction>
              <IconAction
                label={t("logout")}
                onClick={onLogout}
              >
                <LogOut />
              </IconAction>
            </>
          )}
          <aside>
            <i className="avatar">{(staff?.display_name ?? employee).slice(0, 2).toUpperCase()}</i>
            {staff?.display_name ?? employee}
          </aside>
        </div>
      </div>
    </header>
  );
}
