import React, { useState, useEffect } from "react";
import { ShoppingBasket } from "lucide-react";
import { client, demo } from "../../backend/client";
import { readStaff } from "../../backend/catalog";
import { useLanguage } from "../../language";
import "./Access.css";

export async function signOut() {
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
}

function Login() {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const credentials = Object.fromEntries(new FormData(event.currentTarget));
      const { error } = await client.auth.signInWithPassword(credentials);
      setFailed(Boolean(error));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label>
        {t("email")}
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
        />
      </label>
      <label>
        {t("password")}
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      {failed && <p role="alert">{t("loginError")}</p>}
      <button
        className="primary"
        disabled={busy}
      >
        {t(busy ? "loading" : "login")}
      </button>
    </form>
  );
}

export default function Access({ children }) {
  const { t, isTamil, toggle } = useLanguage();
  const languageActionLabel = isTamil ? t("switchToEnglish") : t("switchToTamil");
  const [user, setUser] = useState();
  const [catalog, setCatalog] = useState(null);
  const [failure, setFailure] = useState();
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, session) => setUser(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) {
      setCatalog(null);
      setFailure(null);
      return;
    }
    let current = true;
    readStaff()
      .then((staff) => {
        if (current) setCatalog({ staff, user });
      })
      .catch((error) => {
        if (current) setFailure(error.message === "noAccess" ? "noAccess" : "loadError");
      });
    return () => {
      current = false;
    };
  }, [user]);
  if (demo) return children(null);
  if (user && catalog?.user === user) return children(catalog);
  return (
    <main className="access">
      <div className="line">
        <ShoppingBasket />
        Ratebook
        <button
          aria-label={languageActionLabel}
          title={languageActionLabel}
          lang={isTamil ? "ta" : "en"}
          onClick={toggle}
        >
          {t("languageShort")}
        </button>
      </div>
      {!client ? (
        <p role="alert">{t("configError")}</p>
      ) : user === null ? (
        <Login />
      ) : failure ? (
        <>
          <p role="alert">{t(failure)}</p>
          <button onClick={() => location.reload()}>{t("retry")}</button>
          <button onClick={() => signOut().catch(() => alert(t("logoutError")))}>{t("logout")}</button>
        </>
      ) : (
        <p role="status">{t("loading")}</p>
      )}
    </main>
  );
}
