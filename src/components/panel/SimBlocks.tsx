"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { BlockRow } from "@/lib/sims";

type Aff = { id: string; code: string; name: string; phone: string; start: string; durationMin: number; status: string; sim?: string };
const tz = { timeZone: "Europe/Warsaw" } as const;
const dayLong = (iso: string) => new Intl.DateTimeFormat("pl-PL", { ...tz, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const hour = (iso: string) => new Intl.DateTimeFormat("pl-PL", { ...tz, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const today = () => new Intl.DateTimeFormat("sv-SE", tz).format(new Date());
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

function People({ list, showSim }: { list: Aff[]; showSim?: boolean }) {
  if (!list.length) return <p className="muted" style={{ fontSize: 13.5 }}>Nikt nie jest zapisany w tym czasie.</p>;
  return (
    <div className="rc-state bad" style={{ fontSize: 14 }}>
      <b>{list.length === 1 ? "1 rezerwacja" : `${list.length} rezerwacji`} w tym czasie.</b> Przenieś te osoby w Kalendarzu albo zadzwoń.
      <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
        {list.map((b) => (
          <li key={b.id}>
            {hour(b.start)} · {b.durationMin} min{showSim && b.sim ? ` · ${b.sim}` : ""} · {b.name} · <a href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</a> · <code>{b.code}</code>
            {b.status === "PENDING" ? " (czeka na płatność)" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Wyłączenie wybranych stanowisk na konkretny dzień i godziny, np. na event. */
export default function SimBlocks({ sims, rows }: { sims: { id: string; name: string }[]; rows: BlockRow[] }) {
  const router = useRouter();
  const [f, setF] = useState({ sims: [] as string[], date: today(), from: "18:00", to: "22:00", note: "" });
  const [preview, setPreview] = useState<Aff[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const all = f.sims.length === sims.length;
  const toggle = (id: string) => setF({ ...f, sims: f.sims.includes(id) ? f.sims.filter((x) => x !== id) : [...f.sims, id] });

  useEffect(() => {
    if (!f.sims.length) return setPreview(null);
    const c = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/admin/blocks?sims=${f.sims.join(",")}&date=${f.date}&from=${f.from}&to=${f.to}`, { signal: c.signal })
        .then((r) => r.json())
        .then((d) => setPreview(d.affected ?? []))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); c.abort(); };
  }, [f.sims, f.date, f.from, f.to]);

  async function save() {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/admin/blocks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", ...f }) });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: "Nie udało się. Sprawdź datę i godziny (nie mogą być w przeszłości)." });
    setMsg({ ok: true, text: "Zapisane. Strona nie sprzeda jazd na tych stanowiskach w tym czasie." });
    setF({ ...f, sims: [], note: "" });
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm("Usunąć to wyłączenie? Stanowisko znów będzie do rezerwacji w tym czasie.")) return;
    await fetch("/api/admin/blocks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id }) });
    router.refresh();
  }

  return (
    <div className="sv">
      <div className="sv-row glass" style={{ display: "grid", gap: 14 }}>
        <b>Wyłącz stanowiska na wybrany dzień i godziny</b>
        <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
          <button className={all ? "btn-white" : "btn-ghost"} style={{ height: 38 }} onClick={() => setF({ ...f, sims: all ? [] : sims.map((s) => s.id) })}>Wszystkie</button>
          {sims.map((s) => (
            <button key={s.id} className={f.sims.includes(s.id) ? "btn-white" : "btn-ghost"} style={{ height: 38 }} onClick={() => toggle(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <div className="row" style={{ flexWrap: "wrap", gap: 10, alignItems: "end" }}>
          <label className="field">Dzień<input className="input" type="date" min={today()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field">Od<select className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="field">Do<select className="input" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="field" style={{ flex: 1, minWidth: 200 }}>Powód (widzisz tylko Ty)<input className="input" placeholder="np. event firmowy" maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        </div>
        {preview && <People list={preview} showSim />}
        <button className="btn-white" disabled={busy || !f.sims.length} onClick={save} style={{ justifySelf: "start" }}>
          {f.sims.length ? `Wyłącz ${f.sims.length === 1 ? "1 stanowisko" : `${f.sims.length} stanowisk${f.sims.length < 5 ? "a" : ""}`}` : "Wybierz stanowiska"}
        </button>
        {msg && <p className={msg.ok ? "ok" : "err"}>{msg.text}</p>}
      </div>
      {rows.map((b) => (
        <div key={b.id} className="sv-row glass off">
          <div className="sv-head">
            <b>{b.name}</b>
            <span className="pill CANCELLED">{dayLong(b.start)}, {hour(b.start)}–{hour(b.end)}</span>
            <button className="btn-ghost" onClick={() => remove(b.id)}>Usuń</button>
          </div>
          {b.note && <p className="muted" style={{ fontSize: 13 }}>Powód: {b.note}</p>}
          <People list={b.affected} />
        </div>
      ))}
    </div>
  );
}
