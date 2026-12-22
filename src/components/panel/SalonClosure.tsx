"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pl-PL", { weekday: "short", day: "2-digit", month: "2-digit" });

/** Kalendarz: pasek „Salon zamknięty tego dnia” + najbliższe zamknięte dni. Ustawia się je w panelu → Zamknięcie salonu. */
export default function SalonClosure({ date, closedNote, upcoming }: { date: string; closedNote: string | null; upcoming: { date: string; note: string }[] }) {
  const r = useRouter();
  const [busy, setBusy] = useState(false);
  async function openDay(d: string) {
    if (!confirm(`Otworzyć salon w dniu ${fmtDay(d)}? Klienci znowu będą mogli rezerwować ten dzień na stronie.`)) return;
    setBusy(true);
    await fetch("/api/admin/closures", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "open-day", date: d }) }).catch(() => null);
    setBusy(false);
    r.refresh();
  }
  return (
    <div className="sc">
      {closedNote !== null && (
        <div className="sc-closed">
          <div><b>Salon zamknięty tego dnia</b>{closedNote && <span> · {closedNote}</span>}<small>Klienci nie mogą rezerwować na stronie. Rezerwację telefoniczną nadal możesz dodać.</small></div>
          <button className="btn-ghost" disabled={busy} onClick={() => openDay(date)}>Otwórz salon tego dnia</button>
        </div>
      )}
      {upcoming.length > 0 && (
        <div className="sc-list">
          <span>Najbliższe zamknięte dni:</span>
          {upcoming.map((u) => (
            <a key={u.date} className="sc-chip" href={`/panel/kalendarz?d=${u.date}`}>{fmtDay(u.date)}{u.note ? ` · ${u.note}` : ""}</a>
          ))}
          <a href="/panel/zamkniecie" style={{ color: "inherit" }}>Zmień w „Zamknięcie salonu”</a>
        </div>
      )}
      <style>{`
        .sc { display: grid; gap: 12px; margin-bottom: 22px; }
        .sc-closed { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; justify-content: space-between; padding: 16px 18px; border-radius: 16px; border: 1px solid rgba(225,29,42,.6); background: rgba(225,29,42,.12); }
        .sc-closed small { display: block; color: var(--muted); margin-top: 4px; }
        .sc-list { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 13px; color: var(--muted); }
        .sc-chip { display: inline-flex; align-items: center; border: 1px solid rgba(225,29,42,.5); border-radius: 999px; padding: 4px 12px; color: #fff; text-decoration: none; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        @media (max-width: 720px) { .sc-closed .btn-ghost { width: 100%; } }
      `}</style>
    </div>
  );
}
