"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";

const T = {
  pl: { rep: "Reklamacja lub zgłoszenie", repLead: "Opisz problem. Odpowiemy e-mailem w ciągu 14 dni.", code: "Kod rezerwacji (jeśli dotyczy)", msg: "Opis problemu i czego oczekujesz", send: "Wyślij zgłoszenie", sent: "Wysłane. Kopię dostałeś na e-mail.", err: "Nie udało się wysłać. Spróbuj ponownie albo napisz do nas.", del: "Usuń konto", delQ: "Na pewno usunąć konto? Opłacone rezerwacje zostają ważne, obsłużymy je przez kontakt z salonem.", yes: "Tak, usuń", no: "Nie" },
  en: { rep: "Complaint or report", repLead: "Describe the problem. We reply by email within 14 days.", code: "Booking code (if relevant)", msg: "What happened and what you expect", send: "Send", sent: "Sent. A copy is in your inbox.", err: "Could not send. Try again or contact us.", del: "Delete account", delQ: "Delete your account? Paid bookings stay valid; we handle them through the venue.", yes: "Yes, delete", no: "No" },
};

export default function AccountExtras({ lang, staff }: { lang: "pl" | "en"; staff: boolean }) {
  const t = T[lang];
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"" | "busy" | "ok" | "err">("");
  const [ask, setAsk] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/account/zgloszenie", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ booking: code || undefined, message: msg }) }).catch(() => null);
    setState(r?.ok ? "ok" : "err");
    if (r?.ok) setMsg("");
  }
  async function del() {
    const r = await fetch("/api/account", { method: "DELETE" }).catch(() => null);
    if (r?.ok) signOut({ callbackUrl: "/" });
  }

  return (
    <>
      <form className="glass" style={{ padding: 22, display: "grid", gap: 12 }} onSubmit={send}>
        <h3 style={{ fontSize: 20 }}>{t.rep}</h3>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>{t.repLead}</p>
        <input className="input" placeholder={t.code} value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} />
        <textarea className="input" placeholder={t.msg} value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} minLength={10} maxLength={3000} required style={{ resize: "vertical", minHeight: 110, paddingTop: 12 }} />
        <button className="btn-white" disabled={state === "busy" || msg.trim().length < 10} style={{ height: 50 }}>{t.send}</button>
        {state === "ok" && <p style={{ fontSize: 14 }}>{t.sent}</p>}
        {state === "err" && <p style={{ fontSize: 14, color: "#ff6b6b" }}>{t.err}</p>}
      </form>
      {!staff &&
        (ask ? (
          <div className="glass" style={{ padding: 18, display: "grid", gap: 10 }}>
            <p style={{ fontSize: 14 }}>{t.delQ}</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="btn-ghost" style={{ height: 44, flex: 1, color: "#ff6b6b" }} onClick={del}>{t.yes}</button>
              <button type="button" className="btn-ghost" style={{ height: 44, flex: 1 }} onClick={() => setAsk(false)}>{t.no}</button>
            </div>
          </div>
        ) : (
          <button type="button" className="link-btn" style={{ fontSize: 14, color: "var(--muted)", textDecoration: "underline", background: "none", border: 0, cursor: "pointer" }} onClick={() => setAsk(true)}>{t.del}</button>
        ))}
    </>
  );
}
