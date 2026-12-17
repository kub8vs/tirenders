"use client";

import { useEffect, useState } from "react";

type Day = { date: string; label: string; open: number; close: number };
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// Rezerwacja telefoniczna (też cały salon). Płatność linkiem przez stronę (SMS + mail) albo na miejscu w salonie.
export default function PhoneBooking({ days, step, durations, sims }: { days: Day[]; step: number; durations: number[]; sims: { id: string; name: string }[] }) {
  const [f, setF] = useState({ date: days[0]?.date ?? "", time: "", duration: 60, first: "", last: "", phone: "", email: "", code: "", sims: [] as string[] });
  const [pay, setPay] = useState<"link" | "onsite">("link");
  const clearClient = () => setF((x) => ({ ...x, first: "", last: "", phone: "", email: "", code: "" }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Godziny startu, przy których cała jazda mieści się w godzinach otwarcia (zapis 24 h).
  const times = (date: string, duration: number) => {
    const d = days.find((x) => x.date === date);
    if (!d) return [];
    const out: string[] = [];
    for (let m = d.open; m + duration <= d.close; m += step) out.push(hhmm(m));
    return out;
  };
  const list = times(f.date, f.duration);
  const time = list.includes(f.time) ? f.time : "";
  const toggle = (id: string) => setF({ ...f, sims: f.sims.includes(id) ? f.sims.filter((x) => x !== id) : [...f.sims, id] });
  const all = f.sims.length === sims.length;

  // Cena z rabatem grupowym (2+ −10%, 3+ −20%, cały salon −25%), liczona przez serwer.
  const [q, setQ] = useState<{ list: number; discount: number; total: number; groupPercent: number; promo?: boolean; codeApplied?: boolean; codePercent?: number; codeValid?: boolean | null } | null>(null);
  useEffect(() => {
    if (!f.sims.length) return setQ(null);
    const c = new AbortController();
    fetch(`/api/quote?sims=${f.sims.join(",")}&duration=${f.duration}&day=${f.date}&panel=1${f.code.trim() ? `&code=${encodeURIComponent(f.code.trim())}` : ""}`, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setQ)
      .catch(() => {});
    return () => c.abort();
  }, [f.sims, f.duration, f.date, f.code]);
  // Kalendarz zajętości wybranego dnia: kto już jeździ, serwis i eventy. Klik w wolne pole ustawia godzinę i stanowisko.
  type Busy = { sim: string; start: string; end: string; label: string; kind: string };
  const [occ, setOcc] = useState<{ open: string; close: string; busy: Busy[] } | null>(null);
  useEffect(() => {
    const c = new AbortController();
    setOcc(null);
    fetch(`/api/admin/occupancy?date=${f.date}`, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.open && setOcc(d))
      .catch(() => {});
    return () => c.abort();
  }, [f.date, msg]);
  const day = days.find((x) => x.date === f.date);
  const cells = day ? Array.from({ length: Math.floor((day.close - day.open) / step) }, (_, i) => day.open + i * step) : [];
  const minOf = (iso: string) => {
    const p = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso)).split(":");
    let m = Number(p[0]) * 60 + Number(p[1]);
    if (day && m < day.open && new Date(iso) > new Date(occ?.open ?? 0)) m += 24 * 60; // po północy
    return m;
  };
  const cellBusy = (sim: string, m: number) => occ?.busy.find((b) => b.sim === sim && minOf(b.start) < m + step && minOf(b.end) > m);
  const selStart = time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) : -1;
  const pick = (sim: string, m: number) => setF({ ...f, time: hhmm(m), sims: f.sims.includes(sim) ? f.sims : [...f.sims, sim] });

  const zl = (g: number) => `${(g / 100).toLocaleString("pl-PL", { maximumFractionDigits: 2 })} zł`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", simulatorIds: f.sims, date: f.date, time, durationMin: f.duration, firstName: f.first, lastName: f.last, email: f.email, phone: f.phone, discountCode: q?.codeApplied ? f.code.trim() : null, payment: pay }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok && d.onsite) {
      setMsg({ ok: true, text: `Zablokowano (${d.codes.join(", ")}). Płatność na miejscu: ${zl(d.total)}. ${d.mailed ? "Klient dostał mail z potwierdzeniem." : "Bez maila (nie podano)."} W kalendarzu kliknij „Przyszedł i zapłacił”, kiedy przyjdzie.` });
      setF({ ...f, first: "", last: "", phone: "", email: "", code: "", sims: [] });
    } else if (r.ok) {
      const until = new Date(d.holdExpiresAt).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      setMsg({ ok: true, text: `Zablokowano (${d.codes.join(", ")}). ${d.sms ? "Klient dostał SMS i mail" : "Klient dostał mail (SMS nie poszedł, wyślij mu link sam)"} z linkiem do zapłaty, ważnym do ${until}. Link: ${d.payUrl}` });
      setF({ ...f, first: "", last: "", phone: "", email: "", sims: [] });
    } else
      setMsg({
        ok: false,
        text:
          d.error === "slot_taken" ? "Któreś z wybranych stanowisk jest wtedy zajęte. Wybierz inną godzinę albo inne stanowiska. Nic nie zostało zapisane."
          : d.error === "too_soon" ? "Za mało czasu na zapłatę: termin musi być co najmniej 30 min od teraz."
          : d.error === "closed" ? "Ta godzina wychodzi poza godziny otwarcia."
          : d.error === "need_email" ? "Do linku płatności potrzebny jest e-mail. Albo wybierz „Na miejscu”."
          : "Sprawdź dane: imię i nazwisko, telefon (9 cyfr) i e-mail.",
      });
  };

  return (
    <form onSubmit={submit} className="glass pb" style={{ padding: 22, display: "grid", gap: 18, maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
      <style>{`.pb { grid-template-columns: minmax(0, 1fr); width: 100%; box-sizing: border-box; } .pb > *, .pb .field, .pb .form-grid > * { min-width: 0; } .pb .input { width: 100%; box-sizing: border-box; } .pb .chips-row { flex-wrap: wrap; justify-content: center; } .pb-pay { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; } .pb-actions { display: grid; grid-template-columns: 2fr 1fr; gap: 8px; } .pb-pay button, .pb-actions button { white-space: normal; line-height: 1.2; padding-inline: 14px; min-width: 0; } @media (max-width: 560px) { .pb { padding: 14px !important; } .pb .form-grid { grid-template-columns: minmax(0, 1fr); } .pb-actions { grid-template-columns: 1fr; } .occ-row { grid-template-columns: 84px repeat(${cells.length}, minmax(9px, 1fr)) !important; } } .occ { width: 100%; overflow-x: auto; display: grid; gap: 3px; padding-bottom: 6px; } .occ-row { display: grid; grid-template-columns: 120px repeat(${cells.length}, minmax(9px, 1fr)); gap: 2px; align-items: center; } .occ-row span:first-child { font-size: 12px; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 6px; } .occ-hours i { font-style: normal; font-size: 10px; color: var(--muted); text-align: left; } .occ-c { height: 22px; border: 0; border-radius: 3px; background: rgba(255,255,255,.08); cursor: pointer; padding: 0; } .occ-c:hover:not(:disabled) { background: rgba(255,255,255,.35); } .occ-c:disabled { cursor: default; } .occ-c:disabled:not(.is-booked):not(.is-pending):not(.is-off) { background: rgba(255,255,255,.03); } .is-booked { background: #ff2a2a !important; } .is-pending { background: #d9a21b !important; } .is-off { background: #555 !important; } .is-sel { background: #2fd27a !important; } .occ-legend { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: center; font-size: 12px; } .occ-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; }
.pb .field { justify-items: center; } .pb .field .input { width: 100%; text-align: center; text-align-last: center; } .pb .chips-row { justify-content: center; }`}</style>
      <div className="field">
        <label>Stanowiska</label>
        <div className="chips-row" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {sims.map((s) => (
            <button type="button" key={s.id} className="chip" onClick={() => toggle(s.id)} style={f.sims.includes(s.id) ? { background: "#fff", color: "#000" } : undefined} aria-pressed={f.sims.includes(s.id)}>
              {s.name}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => setF({ ...f, sims: all ? [] : sims.map((s) => s.id) })} style={all ? { background: "#fff", color: "#000" } : undefined} aria-pressed={all}>
            Cały salon
          </button>
        </div>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pb-day">Dzień</label>
          <select id="pb-day" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })}>
            {days.map((d) => <option key={d.date} value={d.date}>{d.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pb-time">Godzina</label>
          <select id="pb-time" className="input" value={time} onChange={(e) => setF({ ...f, time: e.target.value })}>
            <option value="" disabled>Wybierz</option>
            {list.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pb-dur">Czas jazdy</label>
          <select id="pb-dur" className="input" value={f.duration} onChange={(e) => setF({ ...f, duration: Number(e.target.value) })}>
            {durations.map((d) => <option key={d} value={d}>{d} min</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="pb-first">Imię</label><input id="pb-first" className="input" autoComplete="off" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} /></div>
        <div className="field"><label htmlFor="pb-last">Nazwisko</label><input id="pb-last" className="input" autoComplete="off" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} /></div>
        <div className="field"><label htmlFor="pb-phone">Telefon</label><input id="pb-phone" className="input" type="tel" inputMode="tel" autoComplete="off" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="np. 600 100 200" /></div>
        <div className="field"><label htmlFor="pb-email">E-mail{pay === "onsite" ? " (opcjonalnie)" : ""}</label><input id="pb-email" className="input" type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="field">
          <label htmlFor="pb-code">Kod rabatowy (opcjonalnie)</label>
          <input id="pb-code" className="input" autoComplete="off" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
          {f.code.trim() && q && (q.codeValid ? <small style={{ color: "#9ff0c0" }}>Kod działa{q.codePercent ? ` −${q.codePercent}%` : ""}</small> : <small style={{ color: "#ff8a80" }}>Kod nie działa</small>)}
        </div>
      </div>
      {day && (
        <div className="field">
          <label>Zajętość: {day.label}</label>
          <div className="occ" role="grid">
            <div className="occ-row occ-hours">
              <span />
              {cells.map((m) => <i key={m}>{m % 60 === 0 ? hhmm(m % (24 * 60)).slice(0, 2) : ""}</i>)}
            </div>
            {sims.map((s) => (
              <div key={s.id} className="occ-row">
                <span>{s.name}</span>
                {cells.map((m) => {
                  const b = cellBusy(s.id, m);
                  const chosen = f.sims.includes(s.id) && selStart >= 0 && m >= selStart && m < selStart + f.duration;
                  return (
                    <button
                      type="button"
                      key={m}
                      className={`occ-c ${b ? `is-${b.kind}` : ""} ${chosen ? "is-sel" : ""}`}
                      title={b ? `${hhmm(m % 1440)} · ${b.label}` : `${hhmm(m % 1440)} wolne`}
                      disabled={!!b || !list.includes(hhmm(m % 1440))}
                      onClick={() => pick(s.id, m)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <small className="muted occ-legend"><i className="is-booked" /> zajęte <i className="is-pending" /> czeka na płatność <i className="is-off" /> serwis / event / przerwa <i className="is-sel" /> Twój wybór · kliknij wolne pole, żeby ustawić godzinę</small>
        </div>
      )}
      <div className="field">
        <label>Płatność</label>
        <div className="pb-pay">
          <button type="button" className={pay === "link" ? "btn-white" : "btn-ghost"} aria-pressed={pay === "link"} onClick={() => setPay("link")}>Link do płatności</button>
          <button type="button" className={pay === "onsite" ? "btn-white" : "btn-ghost"} aria-pressed={pay === "onsite"} onClick={() => setPay("onsite")}>Na miejscu</button>
        </div>
        <small className="muted">{pay === "link" ? "Klient dostaje link SMS-em i mailem (BLIK, przelew, karta). Termin czeka na zapłatę." : "Klient płaci w salonie przed jazdą. Termin jest zablokowany do końca jazdy."}</small>
      </div>
      {q && (
        <div className="field" role="status">
          <label>Do zapłaty</label>
          <p style={{ margin: 0, fontSize: 26, color: "#fff" }}>
            {q.discount > 0 && <s style={{ color: "var(--muted)", fontSize: 18, marginRight: 10 }}>{zl(q.list)}</s>}
            {zl(q.total)}
          </p>
          {q.discount > 0 && <small style={{ color: "#9ff0c0" }}>{[q.groupPercent ? `${q.promo ? "Otwarcie" : all ? "Cały salon" : "Rabat grupowy"} −${q.groupPercent}%` : "", q.codeApplied ? `kod${q.codePercent ? ` −${q.codePercent}%` : ""}` : ""].filter(Boolean).join(" + ")} (−{zl(q.discount)})</small>}
        </div>
      )}
      <div className="pb-actions">
        <button className="btn-white" type="submit" disabled={busy || !f.sims.length || !time || f.first.trim().length < 2 || f.last.trim().length < 2 || !f.phone || (pay === "link" && !f.email)}>
          {busy ? "Zapisuję…" : pay === "link" ? "Zablokuj termin i wyślij link" : "Zablokuj termin"}
        </button>
        <button className="btn-ghost" type="button" onClick={() => { clearClient(); setMsg(null); }} disabled={busy}>Skasuj klienta</button>
      </div>
      {msg && <p className={msg.ok ? "ok" : "err"} role="status" style={{ wordBreak: "break-word" }}>{msg.text}</p>}
    </form>
  );
}
