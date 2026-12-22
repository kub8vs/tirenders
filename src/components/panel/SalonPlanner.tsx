"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { DayPlan, Rule } from "@/lib/closures";
import type { Clash } from "@/lib/salonClash";

type Mode = "CLOSED" | "EARLY" | "LATE" | "HOURS" | "BREAK";
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "CLOSED", label: "Cały dzień zamknięty", hint: "Klienci nie zarezerwują nic w te dni." },
  { id: "EARLY", label: "Wcześniejsze zamknięcie", hint: "Np. dziś zamykamy o 20:00 zamiast 23:00." },
  { id: "LATE", label: "Późniejsze otwarcie", hint: "Np. otwieramy o 16:00 zamiast 14:00." },
  { id: "HOURS", label: "Inne godziny", hint: "Np. Wigilia 10:00–14:00." },
  { id: "BREAK", label: "Przerwa w ciągu dnia", hint: "Np. 14:00–17:00 sprzątanie albo awaria." },
];
const WD = [1, 2, 3, 4, 5, 6, 0];
const WD_SHORT = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];
const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "short" });
const fmtDT = (iso: string) => new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const dow = (d: string) => new Date(`${d}T12:00:00`).getDay();

function ruleText(r: Rule) {
  const range = r.dateFrom === r.dateTo ? fmtDay(r.dateFrom) : `${fmtDay(r.dateFrom)} – ${fmtDay(r.dateTo)}`;
  const days = r.weekdays.length ? ` · tylko ${WD.filter((d) => r.weekdays.includes(d)).map((d) => WD_SHORT[d]).join(", ")}` : "";
  const what =
    r.kind === "CLOSED" ? "Zamknięte cały dzień"
    : r.kind === "BREAK" ? `Przerwa ${r.open}–${r.close}`
    : r.open && r.close ? `Godziny ${r.open}–${r.close}`
    : r.close ? `Zamykamy o ${r.close}`
    : `Otwieramy o ${r.open}`;
  return { range: range + days, what };
}

export default function SalonPlanner({ today, plans, rules, clash, canRefund, holidays }: { today: string; plans: DayPlan[]; rules: Rule[]; clash: Clash[]; canRefund: boolean; holidays: Record<number, { date: string; name: string }[]> }) {
  const r = useRouter();
  const byDate = useMemo(() => new Map(plans.map((p) => [p.date, p])), [plans]);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("CLOSED");
  const [f, setF] = useState({ from: today, to: today, open: "", close: "", note: "", message: "", messageDays: 7, repeat: false, weekdays: [] as number[] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [hYear, setHYear] = useState(Number(today.slice(0, 4)) + 1);
  const [hOpen, setHOpen] = useState(false);
  const [hPick, setHPick] = useState<string[]>([]);

  useEffect(() => {
    try { setHidden(JSON.parse(localStorage.getItem("salon-clash-handled") ?? "[]")); } catch {}
  }, []);
  useEffect(() => {
    setHPick((holidays[hYear] ?? []).filter((h) => h.date >= today && !byDate.get(h.date)?.ruleClosed).map((h) => h.date));
  }, [hYear, holidays, today, byDate]);

  const plan = (d: string) => byDate.get(d);
  const base = plan(f.from)?.base;

  async function post(body: object) {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/closures", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    return { ok: res.ok, d };
  }

  async function add() {
    const kind = mode === "CLOSED" ? "CLOSED" : mode === "BREAK" ? "BREAK" : "HOURS";
    const open = mode === "EARLY" ? null : mode === "CLOSED" ? null : f.open || null;
    const close = mode === "LATE" ? null : mode === "CLOSED" ? null : f.close || null;
    if (mode !== "CLOSED" && ((mode !== "EARLY" && !open) || (mode !== "LATE" && !close))) return setMsg({ ok: false, text: "Wpisz godzinę." });
    const range = f.from === f.to ? fmtDay(f.from) : `od ${fmtDay(f.from)} do ${fmtDay(f.to)}`;
    if (mode === "CLOSED" && !confirm(`Zamknąć salon ${range}? Klienci nie zarezerwują wtedy nic na stronie.`)) return;
    const { ok, d } = await post({ action: "add", kind, from: f.from, to: f.to, weekdays: f.repeat ? f.weekdays : [], open, close, note: f.note, message: f.message, messageDays: Number(f.messageDays) || 0 });
    if (!ok) return setMsg({ ok: false, text: d.error === "hours" ? "Sprawdź godziny: koniec musi być po początku." : "Nie udało się zapisać. Sprawdź daty i godziny." });
    const n = (d.clash ?? []).length;
    setMsg({ ok: true, text: `Zapisano.${n ? ` ${n} ${n === 1 ? "osoba ma" : "osoby mają"} już rezerwację w tym czasie, lista jest poniżej.` : " Nikt nie ma rezerwacji w tym czasie."}` });
    setF({ ...f, note: "", message: "" });
    r.refresh();
  }

  async function del(rule: Rule) {
    const t = ruleText(rule);
    if (!confirm(`Usunąć: ${t.what}, ${t.range}? Wrócą zwykłe godziny.`)) return;
    const { ok } = await post({ action: "delete", id: rule.id });
    setMsg(ok ? { ok: true, text: "Usunięto. W te dni znowu obowiązują zwykłe godziny." } : { ok: false, text: "Nie udało się usunąć." });
    r.refresh();
  }

  async function cancelClash(c: Clash) {
    if (!confirm(`Odwołać rezerwację ${c.code} (${c.name}, ${fmtDT(c.start)})?${c.status === "PAID" ? ` Klient dostanie pełny zwrot ${(c.price / 100).toFixed(2)} zł` : ""} i mail z przeprosinami.`)) return;
    const { ok, d } = await post({ action: "cancel-clash", id: c.id });
    setMsg(ok ? { ok: true, text: `Rezerwacja ${c.code} odwołana, klient dostał mail z przeprosinami.` } : { ok: false, text: d.error === "refund_no_funds" ? "Tpay nie zrobił zwrotu: za mało środków na saldzie Tpay." : d.error === "refund_failed" ? "Tpay nie zrobił zwrotu. Spróbuj za minutę (kliknij raz)." : "Nie udało się odwołać." });
    r.refresh();
  }

  function handled(c: Clash) {
    const next = [...hidden, c.id];
    setHidden(next);
    localStorage.setItem("salon-clash-handled", JSON.stringify(next));
  }

  async function addHolidays() {
    const days = (holidays[hYear] ?? []).filter((h) => hPick.includes(h.date));
    if (!days.length) return;
    if (!confirm(`Zamknąć salon w ${days.length} ${days.length === 1 ? "dzień" : "dni"} świąteczne ${hYear}?`)) return;
    const { ok } = await post({ action: "holidays", days });
    setMsg(ok ? { ok: true, text: `Dodano ${days.length} zamkniętych dni świątecznych.` } : { ok: false, text: "Nie udało się dodać świąt." });
    if (ok) setHOpen(false);
    r.refresh();
  }

  function pickDay(d: string) {
    setSel(d);
    setF((x) => ({ ...x, from: d, to: d }));
  }

  // Siatka miesiąca od poniedziałku.
  const [yy, mm] = month.split("-").map(Number);
  const first = `${month}-01`;
  const lead = (dow(first) + 6) % 7;
  const daysIn = new Date(yy, mm, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const shift = (n: number) => { const d = new Date(yy, mm - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };
  const minMonth = today.slice(0, 7);
  const maxMonth = plans[plans.length - 1]?.date.slice(0, 7) ?? minMonth;

  const selRules = sel ? rules.filter((x) => sel >= x.dateFrom && sel <= x.dateTo && (!x.weekdays.length || x.weekdays.includes(dow(sel)))) : [];
  const selPlan = sel ? plan(sel) : null;
  const openClash = clash.filter((c) => !hidden.includes(c.id));
  const needTimes = mode !== "CLOSED";

  return (
    <div className="sp">
      {msg && <p className={`sp-msg ${msg.ok ? "ok" : "err"}`} role="status">{msg.text}</p>}

      {openClash.length > 0 && (
        <section className="sp-card sp-clash">
          <h2>Rezerwacje w czasie, gdy salon jest zamknięty ({openClash.length})</h2>
          <p className="sp-muted">Przy każdej osobie wybierz, co robisz. Odwołanie zwraca całą kwotę i wysyła mail z przeprosinami.{!canRefund && " Odwołać ze zwrotem może tylko właściciel."}</p>
          <ul>
            {openClash.map((c) => (
              <li key={c.id}>
                <div>
                  <b>{fmtDT(c.start)}</b> · {c.name} · {c.code}
                  <small><a href={`tel:${c.phone}`}>{c.phone}</a>{c.email && <> · {c.email}</>} · {c.status === "PAID" ? `opłacona ${(c.price / 100).toFixed(2)} zł` : "czeka na płatność"}</small>
                </div>
                <div className="sp-actions">
                  {canRefund && <button className="btn-white" disabled={busy} onClick={() => cancelClash(c)}>Odwołaj ze zwrotem i wyślij przeprosiny</button>}
                  <a className="btn-ghost" href={`tel:${c.phone}`} onClick={() => handled(c)}>Zadzwonię sam</a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sp-grid">
        <section className="sp-card sp-cal">
          <div className="sp-cal-head">
            <button className="btn-ghost" aria-label="Poprzedni miesiąc" disabled={month <= minMonth} onClick={() => shift(-1)}>←</button>
            <b>{MONTHS[mm - 1]} {yy}</b>
            <button className="btn-ghost" aria-label="Następny miesiąc" disabled={month >= maxMonth} onClick={() => shift(1)}>→</button>
          </div>
          <div className="sp-week">{WD.map((d) => <span key={d}>{WD_SHORT[d]}</span>)}</div>
          <div className="sp-days">
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const p = plan(d);
              const past = d < today;
              const cls = p?.closed ? "closed" : p?.changed ? "changed" : "";
              return (
                <button key={d} className={`sp-day ${cls} ${sel === d ? "sel" : ""} ${d === today ? "today" : ""}`} disabled={past} onClick={() => pickDay(d)} title={p?.notes.join(", ") || undefined}>
                  <b>{Number(d.slice(8))}</b>
                  <small>{p?.closed ? "zamkn." : p?.changed ? `${p.open}–${p.close}` : p?.open ? `${p.open}–${p.close}` : ""}</small>
                </button>
              );
            })}
          </div>
          <div className="sp-legend"><span><i className="closed" /> zamknięte</span><span><i className="changed" /> inne godziny / przerwa</span><span><i /> zwykłe godziny</span></div>

          {sel && selPlan && (
            <div className="sp-sel">
              <b>{fmtDay(sel)}</b>
              <span className="sp-muted">
                {selPlan.closed ? "Salon zamknięty" : `Otwarte ${selPlan.open}–${selPlan.close}`}
                {selPlan.breaks.length > 0 && `, przerwa ${selPlan.breaks.map((b) => `${b.from}–${b.to}`).join(", ")}`}
                {selPlan.base && ` (zwykle ${selPlan.base.open}–${selPlan.base.close})`}
              </span>
              {selRules.map((x) => (
                <div key={x.id} className="sp-rule">
                  <span>{ruleText(x).what}{x.note ? ` · ${x.note}` : ""}<small>{ruleText(x).range}</small></span>
                  <button className="btn-ghost" disabled={busy} onClick={() => del(x)}>Usuń</button>
                </div>
              ))}
              {selRules.length === 0 && <span className="sp-muted">Bez zmian. Ustaw zmianę w formularzu obok.</span>}
              <a className="sp-link" href={`/panel/kalendarz?d=${sel}`}>Zobacz rezerwacje tego dnia →</a>
            </div>
          )}
        </section>

        <section className="sp-card sp-form">
          <h2>Dodaj zmianę</h2>
          <div className="sp-modes" role="radiogroup">
            {MODES.map((m) => (
              <button key={m.id} role="radio" aria-checked={mode === m.id} className={mode === m.id ? "on" : ""} onClick={() => setMode(m.id)}>{m.label}</button>
            ))}
          </div>
          <p className="sp-muted">{MODES.find((m) => m.id === mode)!.hint}</p>
          <div className="sp-row">
            <label>Od dnia<input className="input" type="date" min={today} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></label>
            <label>Do dnia<input className="input" type="date" min={f.from} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          </div>
          {needTimes && (
            <div className="sp-row">
              {mode !== "EARLY" && <label>{mode === "BREAK" ? "Zamknięte od" : "Otwieramy o"}<input className="input" type="time" step={900} value={f.open} placeholder={base?.open} onChange={(e) => setF({ ...f, open: e.target.value })} /></label>}
              {mode !== "LATE" && <label>{mode === "BREAK" ? "do" : "Zamykamy o"}<input className="input" type="time" step={900} value={f.close} placeholder={base?.close} onChange={(e) => setF({ ...f, close: e.target.value })} /></label>}
            </div>
          )}
          {needTimes && base && <p className="sp-muted" style={{ marginTop: -4 }}>Zwykle {fmtDay(f.from)}: {base.open}–{base.close}.</p>}
          <label className="sp-check"><input type="checkbox" checked={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.checked })} /> Powtarzaj tylko w wybrane dni tygodnia</label>
          {f.repeat && (
            <div className="sp-wd">
              {WD.map((d) => (
                <button key={d} className={f.weekdays.includes(d) ? "on" : ""} onClick={() => setF({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] })}>{WD_SHORT[d]}</button>
              ))}
              <span className="sp-muted">Np. każdy poniedziałek od {fmtDay(f.from)} do {fmtDay(f.to)}.</span>
            </div>
          )}
          <label>Powód (widzi tylko obsługa)<input className="input" maxLength={120} placeholder="np. Święta, serwis, impreza zamknięta" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          <label>Komunikat dla klientów na stronie (opcjonalnie)<textarea className="input" rows={2} maxLength={240} placeholder="np. 24–26.12 salon zamknięty. Wesołych Świąt!" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
          {f.message.trim() && (
            <label className="sp-inline">Pokazuj na stronie od <input className="input" type="number" min={0} max={60} value={f.messageDays} onChange={(e) => setF({ ...f, messageDays: Number(e.target.value) })} /> dni przed</label>
          )}
          <button className="btn-white sp-submit" disabled={busy || !f.from || !f.to || (f.repeat && !f.weekdays.length)} onClick={add}>{busy ? "Zapisuję…" : mode === "CLOSED" ? "Zamknij salon" : "Zapisz godziny"}</button>
        </section>
      </div>

      <section className="sp-card">
        <div className="sp-h">
          <h2>Święta</h2>
          <button className="btn-ghost" onClick={() => setHOpen(!hOpen)}>{hOpen ? "Schowaj" : `Dodaj polskie święta ${hYear}`}</button>
        </div>
        {hOpen && (
          <div className="sp-hol">
            <div className="sp-wd">
              {Object.keys(holidays).map((y) => <button key={y} className={Number(y) === hYear ? "on" : ""} onClick={() => setHYear(Number(y))}>{y}</button>)}
            </div>
            <p className="sp-muted">Odznacz dni, w które salon ma być otwarty.</p>
            <ul>
              {(holidays[hYear] ?? []).map((h) => {
                const past = h.date < today;
                const done = !!plan(h.date)?.ruleClosed;
                return (
                  <li key={h.date}>
                    <label className="sp-check">
                      <input type="checkbox" disabled={past || done} checked={hPick.includes(h.date)} onChange={(e) => setHPick(e.target.checked ? [...hPick, h.date] : hPick.filter((x) => x !== h.date))} />
                      <span>{fmtDay(h.date)} · {h.name}{done ? " (już zamknięte)" : past ? " (minęło)" : ""}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <button className="btn-white" disabled={busy || !hPick.length} onClick={addHolidays}>Zamknij salon w zaznaczone dni ({hPick.length})</button>
          </div>
        )}
      </section>

      <section className="sp-card">
        <h2>Zaplanowane zmiany ({rules.length})</h2>
        {rules.length === 0 && <p className="sp-muted">Na razie wszystko według zwykłych godzin.</p>}
        <ul className="sp-rules">
          {rules.map((x) => {
            const t = ruleText(x);
            return (
              <li key={x.id} className={`sp-rule ${x.kind === "CLOSED" ? "k-closed" : "k-changed"}`}>
                <span>
                  {t.what}{x.note ? ` · ${x.note}` : ""}
                  <small>{t.range}{x.message ? ` · komunikat: „${x.message}”` : ""}</small>
                </span>
                <button className="btn-ghost" disabled={busy} onClick={() => del(x)}>Usuń</button>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="sp-muted">Zamykasz tylko część stanowisk (np. 6DOF w serwisie)? Zrób to w <a href="/panel/symulatory">Symulatory → Wyłączenia na event</a>.</p>

      <style>{`
        .sp { display: grid; gap: 18px; min-width: 0; }
        .sp h2 { font-size: 18px; margin: 0 0 10px; }
        .sp-muted { color: var(--muted); font-size: 13px; margin: 0; }
        .sp-card { border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.03); border-radius: 18px; padding: 18px; min-width: 0; }
        .sp-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 18px; align-items: start; }
        .sp-msg { margin: 0; padding: 12px 14px; border-radius: 12px; font-size: 14px; }
        .sp-msg.ok { background: rgba(61,220,132,.1); border: 1px solid rgba(61,220,132,.4); color: #9ff0bf; }
        .sp-msg.err { background: rgba(225,29,42,.12); border: 1px solid rgba(225,29,42,.5); color: #ffb3b8; }
        .sp-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
        .sp-cal-head b { text-transform: capitalize; font-size: 17px; }
        .sp-cal-head .btn-ghost { min-width: 46px; padding: 0 14px; }
        .sp-week, .sp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
        .sp-week span { text-align: center; font-size: 12px; color: var(--muted); text-transform: uppercase; }
        .sp-days { margin-top: 6px; }
        .sp-day { min-width: 0; aspect-ratio: 1 / .92; border-radius: 10px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; cursor: pointer; padding: 2px; font: inherit; }
        .sp-day b { font-size: 15px; }
        .sp-day small { font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .sp-day:disabled { opacity: .3; cursor: default; }
        .sp-day.closed { background: rgba(225,29,42,.28); border-color: rgba(225,29,42,.7); }
        .sp-day.closed small { color: #ffc2c6; }
        .sp-day.changed { background: rgba(217,162,27,.22); border-color: rgba(217,162,27,.7); }
        .sp-day.changed small { color: #ffe1a1; }
        .sp-day.today { outline: 2px solid rgba(255,255,255,.5); outline-offset: -2px; }
        .sp-day.sel { outline: 2px solid #fff; outline-offset: 1px; }
        .sp-legend { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 12px; font-size: 12px; color: var(--muted); }
        .sp-legend i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -2px; margin-right: 4px; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2); }
        .sp-legend i.closed { background: rgba(225,29,42,.5); border-color: rgba(225,29,42,.8); }
        .sp-legend i.changed { background: rgba(217,162,27,.45); border-color: rgba(217,162,27,.8); }
        .sp-sel { display: grid; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.1); }
        .sp-link { font-size: 13px; color: inherit; }
        .sp-form { display: grid; gap: 12px; }
        .sp-form label, .sp-hol label { display: grid; gap: 6px; font-size: 13px; color: var(--muted); min-width: 0; }
        .sp .input { width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
        .sp input.input { height: 46px; }
        .sp textarea.input { resize: vertical; padding-top: 10px; }
        .sp input[type="date"], .sp input[type="time"] { -webkit-appearance: none; appearance: none; text-align: left; line-height: 46px; padding-block: 0; display: block; }
        .sp input[type="date"]::-webkit-date-and-time-value, .sp input[type="time"]::-webkit-date-and-time-value { text-align: left; }
        .sp-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
        .sp-modes { display: flex; flex-wrap: wrap; gap: 8px; }
        .sp-modes button, .sp-wd button { border: 1px solid rgba(255,255,255,.2); background: transparent; color: #fff; border-radius: 999px; padding: 9px 14px; font: inherit; font-size: 13px; cursor: pointer; }
        .sp-modes button.on, .sp-wd button.on { background: #fff; color: #000; border-color: #fff; }
        .sp-wd { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .sp-wd button { padding: 8px 12px; min-width: 44px; }
        .sp-check { display: flex !important; grid-template-columns: none; align-items: center; gap: 10px !important; font-size: 14px !important; color: #fff !important; cursor: pointer; }
        .sp-check input { width: 18px; height: 18px; flex: none; }
        .sp-inline { display: flex !important; align-items: center; gap: 8px !important; flex-wrap: wrap; }
        .sp-inline .input { width: 80px !important; }
        .sp-submit { justify-self: start; }
        .sp-h { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
        .sp-h h2 { margin: 0; }
        .sp-hol { display: grid; gap: 12px; margin-top: 14px; }
        .sp-hol ul, .sp-rules, .sp-clash ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
        .sp-hol button.btn-white { justify-self: start; }
        .sp-rule { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.04); border-left: 3px solid rgba(255,255,255,.3); }
        .sp-rule.k-closed { border-left-color: #e11d2a; }
        .sp-rule.k-changed { border-left-color: #d9a21b; }
        .sp-rule span { min-width: 0; overflow-wrap: anywhere; }
        .sp-rule small, .sp-clash small { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
        .sp-rule .btn-ghost { flex: none; }
        .sp-clash { border-color: rgba(217,162,27,.6); background: rgba(217,162,27,.08); }
        .sp-clash li { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 0; border-top: 1px solid rgba(255,255,255,.08); }
        .sp-clash li > div:first-child { min-width: 0; overflow-wrap: anywhere; }
        .sp-clash a { color: inherit; }
        .sp-actions { display: flex; gap: 8px; flex-wrap: wrap; min-width: 0; max-width: 100%; }
        .sp-actions > * { white-space: normal; text-align: center; height: auto; min-height: 46px; line-height: 1.25; padding-block: 10px; }
        @media (max-width: 900px) { .sp-grid { grid-template-columns: minmax(0, 1fr); } }
        @media (max-width: 560px) {
          .sp-card { padding: 14px; border-radius: 14px; }
          .sp-week, .sp-days { gap: 4px; }
          .sp-day { aspect-ratio: 1 / 1.05; border-radius: 8px; }
          .sp-day b { font-size: 14px; }
          .sp-day small { font-size: 8.5px; }
          .sp-row { grid-template-columns: minmax(0, 1fr); }
          .sp-submit, .sp-hol button.btn-white, .sp-actions, .sp-actions > * { width: 100%; justify-content: center; text-align: center; }
          .sp-rule { flex-direction: column; align-items: stretch; }
          .sp-rule .btn-ghost { width: 100%; }
        }
      `}</style>
    </div>
  );
}
