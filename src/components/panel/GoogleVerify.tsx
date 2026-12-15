"use client";
import { useState } from "react";

export default function GoogleVerify({ current }: { current: string | null }) {
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(value: string) {
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ google: value }) });
    setBusy(false);
    if (r.ok) {
      setMsg(value ? "Zapisane. Teraz w Search Console kliknij „Zweryfikuj”." : "Usunięte.");
      setTimeout(() => location.reload(), 1500);
    } else setMsg("To nie wygląda na kod Google. Wklej cały tag <meta …> skopiowany z Search Console.");
  }
  return (
    <div className="glass panel-box" style={{ maxWidth: 680, display: "grid", gap: 10, marginBottom: 24 }}>
      <b style={{ fontWeight: 500 }}>Google Search Console</b>
      <p className="muted" style={{ margin: 0 }}>
        {current ? <>Kod Google jest na stronie ✓ ({current.slice(0, 10)}…)</> : "Wklej tutaj tag HTML z Search Console (metoda weryfikacji „Tag HTML”) i kliknij Zapisz."}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input className="input" style={{ flex: "1 1 280px" }} placeholder='<meta name="google-site-verification" content="…" />' value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn-white" disabled={busy || !v.trim()} onClick={() => save(v)}>Zapisz</button>
        {current && <button className="btn-ghost" disabled={busy} onClick={() => save("")}>Usuń</button>}
      </div>
      {msg && <p className="muted" style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}
