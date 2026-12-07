"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

const T = {
  pl: { title: "Nowe hasło.", expired: "Link wygasł albo był już użyty. Poproś o nowy na stronie logowania.", back: "Do logowania", a: "Nowe hasło (min. 8 znaków)", b: "Powtórz hasło", diff: "Hasła się różnią.", save: "Zapisz i zaloguj", fail: "Nie udało się. Link mógł wygasnąć, poproś o nowy.", weak: "To konto panelu: hasło musi mieć min. 10 znaków." },
  en: { title: "New password.", expired: "This link has expired or was already used. Request a new one on the sign-in page.", back: "Sign in", a: "New password (min. 8 characters)", b: "Repeat password", diff: "Passwords don't match.", save: "Save and sign in", fail: "That didn't work. The link may have expired, request a new one.", weak: "Panel account: password needs at least 10 characters." },
};

export default function ResetPassword({ lang, token, email }: { lang: "pl" | "en"; token: string | null; email: string | null }) {
  const t = T[lang];
  const [p, setP] = useState({ a: "", b: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!token || !email)
    return (
      <div style={{ display: "grid", gap: 20 }}>
        <h1 style={{ fontSize: "clamp(44px, 7vw, 80px)" }}>{t.title}</h1>
        <p>{t.expired}</p>
        <a className="btn-white" href="/konto/logowanie">{t.back}</a>
      </div>
    );
  const save = async () => {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: p.a }) });
    if (!r.ok) {
      setBusy(false);
      return setMsg(r.status === 400 ? t.weak : t.fail);
    }
    await signIn("password", { email, password: p.a, redirect: false });
    window.location.href = "/konto";
  };
  return (
    <form style={{ display: "grid", gap: 16 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <h1 style={{ fontSize: "clamp(44px, 7vw, 80px)" }}>{t.title}</h1>
      <p style={{ wordBreak: "break-all", color: "var(--muted)" }}>{email}</p>
      <input type="email" value={email} autoComplete="username" readOnly hidden />
      <div className="field">
        <label htmlFor="rp-a">{t.a}</label>
        <input id="rp-a" className="input" type="password" autoComplete="new-password" value={p.a} onChange={(e) => setP({ ...p, a: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="rp-b">{t.b}</label>
        <input id="rp-b" className="input" type="password" autoComplete="new-password" value={p.b} onChange={(e) => setP({ ...p, b: e.target.value })} />
      </div>
      {p.b && p.a !== p.b && <p className="err">{t.diff}</p>}
      <button className="btn-white" type="submit" disabled={busy || p.a.length < 8 || p.a !== p.b}>{t.save}</button>
      {msg && <p className="err" role="status">{msg}</p>}
    </form>
  );
}
