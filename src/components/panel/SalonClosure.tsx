"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Clash = { code: string; name: string; phone: string; start: string };
const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pl-PL", { weekday: "short", day: "2-digit", month: "2-digit" });

/** Kalendarz: zamknięcie salonu na wybrane dni + lista najbliższych zamkniętych dni. */
export default function SalonClosure({ date, closedNote, upcoming, page = false }: { date: string; closedNote: string | null; upcoming: { date: string; note: string }[]; page?: boolean }) {
  const r = useRouter();
  const [open, setOpen] = useState(page);
  const [f, setF] = useState({ from: date, to: date, note: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [clash, setClash] = useState<Clash[]>([]);

  async function send(action: "close" | "open", from: string, to: string, note = "") {
    if (action === "close" && !confirm(`Zamknąć salon ${from === to ? `w dniu ${fmtDay(from)}` : `od ${fmtDay(from)} do ${fmtDay(to)}`}? Klienci nie zarezerwują wtedy nic na stronie.`)) return;
    setBusy(true); setMsg("");
    const res = await fetch("/api/admin/closures", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, from, to, note }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg("Nie udało się. Sprawdź daty i spróbuj jeszcze raz.");
    setClash(d.clash ?? []);
    setMsg(action === "close" ? `Salon zamknięty (${d.days} ${d.days === 1 ? "dzień" : "dni"}).` : "Salon znowu otwarty.");
    if (!page) setOpen(false);
    r.refresh();
  }

  return (
    <div className="sc">
      {page ? null : closedNote !== null ? (
        <div className="sc-closed">
          <div><b>Salon zamknięty tego dnia</b>{closedNote && <span> · {closedNote}</span>}<small>Klienci nie mogą rezerwować na stronie. Rezerwację telefoniczną nadal możesz dodać.</small></div>
          <button className="btn-ghost" disabled={busy} onClick={() => send("open", date, date)}>Otwórz salon tego dnia</button>
        </div>
      ) : null}
      {open && (
        <div className="sc-form glass">
          <label>Od<input className="input" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></label>
          <label>Do<input className="input" type="date" value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          <label className="sc-note">Powód (widzi tylko obsługa)<input className="input" maxLength={120} placeholder="np. Święta, urlop, remont" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          <button className="btn-white" disabled={busy || !f.from || !f.to} onClick={() => send("close", f.from, f.to, f.note)}>{busy ? "Zapisuję…" : "Zamknij salon"}</button>
        </div>
      )}
      {msg && <p className="sc-msg">{msg}</p>}
      {clash.length > 0 && (
        <div className="sc-clash">
          <b>Te osoby mają już rezerwację w zamknięte dni. Zadzwoń do nich i przenieś albo odwołaj rezerwację:</b>
          <ul>{clash.map((c) => <li key={c.code}>{new Date(c.start).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" })} · {c.name} · <a href={`tel:${c.phone}`}>{c.phone}</a> · {c.code}</li>)}</ul>
        </div>
      )}
      {page && upcoming.length === 0 && <p style={{ color: "var(--muted)", margin: 0 }}>Na razie salon nie ma zaplanowanych zamkniętych dni.</p>}
      {upcoming.length > 0 && (
        <div className="sc-list">
          <span>{page ? "Zamknięte dni (× otwiera salon z powrotem):" : "Najbliższe zamknięte dni:"}</span>
          {upcoming.map((u) => (
            <span key={u.date} className="sc-chip">
              <a href={`/panel/kalendarz?d=${u.date}`}>{fmtDay(u.date)}{u.note ? ` · ${u.note}` : ""}</a>
              <button aria-label="Otwórz salon" title="Otwórz salon tego dnia" disabled={busy} onClick={() => send("open", u.date, u.date)}>×</button>
            </span>
          ))}
        </div>
      )}
      <style>{`
        .sc { display: grid; gap: 12px; margin-bottom: 22px; }
        .sc-toggle { justify-self: start; }
        .sc-closed { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; justify-content: space-between; padding: 16px 18px; border-radius: 16px; border: 1px solid rgba(225,29,42,.6); background: rgba(225,29,42,.12); }
        .sc-closed small { display: block; color: var(--muted); margin-top: 4px; }
        .sc-form { display: grid; grid-template-columns: 1fr 1fr 2fr auto; gap: 12px; align-items: end; padding: 16px; }
        .sc-form label { display: grid; gap: 6px; font-size: 13px; color: var(--muted); }
        .sc-form label { min-width: 0; }
        .sc-form .input { width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; height: 46px; display: block; }
        .sc-form input[type="date"] { -webkit-appearance: none; appearance: none; text-align: left; line-height: 46px; padding-block: 0; }
        .sc-form input[type="date"]::-webkit-date-and-time-value { text-align: left; }
        .sc-msg { margin: 0; color: #7ee08a; }
        .sc-clash { padding: 14px 16px; border-radius: 14px; border: 1px solid #d9a21b; background: rgba(217,162,27,.1); }
        .sc-clash ul { margin: 8px 0 0; padding-left: 18px; display: grid; gap: 4px; }
        .sc-list { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 13px; color: var(--muted); }
        .sc-chip { display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgba(225,29,42,.5); border-radius: 999px; padding: 4px 6px 4px 12px; color: #fff; }
        .sc-chip a { color: inherit; text-decoration: none; }
        .sc-chip button { width: 22px; height: 22px; border-radius: 50%; border: 0; background: rgba(255,255,255,.12); color: #fff; cursor: pointer; }
        @media (max-width: 720px) { .sc-form { grid-template-columns: minmax(0, 1fr); } .sc-closed .btn-ghost { width: 100%; } .sc-chip { max-width: 100%; } .sc-chip a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } }
      `}</style>
    </div>
  );
}
