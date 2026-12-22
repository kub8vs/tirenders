"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bufferAfter } from "@/config/site";

type Bk = { id: string; code: string; simulatorId: string; start: string; end: string; name: string; phone: string; email: string; status: string; price: number; checkedIn: boolean; source: string; time: string; note: string; hold?: string | null; paid?: boolean; refunded?: number; channel?: string; onsiteDue?: boolean; groupId?: string | null };

const STATUS: Record<string, string> = { PAID: "Opłacona", COMPLETED: "Była", NO_SHOW: "Nie przyszedł", PENDING: "Płaci…", CANCELLED: "Odwołana", REFUNDED: "Zwrot" };
const PX_PER_MIN = 1.6;
const LEGEND: [string, string, string][] = [
  ["Opłacona", "rgba(255,255,255,.1)", "rgba(255,255,255,.25)"],
  ["Płaci teraz (termin trzymany chwilę)", "rgba(255,200,0,.08)", "rgba(255,200,0,.5)"],
  ["Klient na miejscu", "rgba(61,220,132,.14)", "rgba(61,220,132,.6)"],
  ["Nie przyszedł", "rgba(255,42,42,.06)", "rgba(255,42,42,.3)"],
];
// Skąd przyszła rezerwacja: kolorowy pasek z lewej + dopisek (kub 15.12).
const CHANNEL: Record<string, [string, string]> = {
  ONLINE: ["Ze strony", "#4da3ff"],
  PHONE: ["Telefonicznie", "#b07cff"],
  SALON: ["Z salonu", "#ff9f43"],
  VOUCHER: ["Voucher", "#ff5fa2"],
};
const fmt = (iso: string) => new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }).format(new Date(iso));

export default function DayCalendar({ open, close, sims, bookings, canRefund }: { canRefund: boolean; open: string; close: string; sims: { id: string; name: string; active: boolean }[]; bookings: Bk[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Bk | null>(null);
  const [refund, setRefund] = useState<string>("");
  const [msg, setMsg] = useState<string | null>(null);
  const [walk, setWalk] = useState(false);
  // Kalendarz odświeża się sam co 5 minut i po powrocie do karty, ale nie wtedy, gdy otwarta jest rezerwacja.
  useEffect(() => {
    if (sel || walk) return;
    const tick = () => document.visibilityState === "visible" && router.refresh();
    const t = setInterval(tick, 5 * 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [sel, walk, router]);
  const o = new Date(open).getTime();
  const c = new Date(close).getTime();
  const totalMin = (c - o) / 60000;
  const hours: number[] = [];
  for (let t = o; t <= c; t += 3600_000) hours.push(t);
  const now = Date.now();
  // Na siatce tylko rezerwacje, które naprawdę zajmują stanowisko. Odwołane, zwrócone i nieopłacone po czasie znikają od razu
  // (termin jest wtedy wolny) i lądują w liście pod kalendarzem.
  const blocks = (b: Bk) => ["PAID", "COMPLETED", "NO_SHOW"].includes(b.status) || (b.status === "PENDING" && !!b.hold && new Date(b.hold).getTime() > now);
  const live = bookings.filter(blocks);
  const gone = bookings.filter((b) => !blocks(b));

  const [busy, setBusy] = useState(false);
  const act = async (body: object) => {
    if (busy) return;
    setBusy(true);
    setMsg("Zapisuję… (zwrot w Tpay może potrwać do minuty, nie klikaj ponownie)");
    const r = await fetch("/api/admin/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    const ERR: Record<string, string> = {
      refund_no_funds: "Tpay nie zwrócił pieniędzy: za mało środków na saldzie Tpay. Doładuj saldo w panelu Tpay albo zrób zwrot przelewem i odwołaj z kwotą zwrotu 0.",
      refund_failed: "Tpay odrzucił zwrot. Spróbuj ponownie albo zrób zwrot w panelu Tpay.",
      not_allowed: "Tej rezerwacji nie da się już odwołać.",
      slot_taken: "Ten termin jest zajęty.",
      forbidden: "Brak uprawnień.",
    };
    setBusy(false);
    setMsg(r.ok ? "Zapisano" : `Błąd: ${ERR[d.error] ?? d.error ?? "coś poszło nie tak, spróbuj ponownie"}`);
    if (r.ok) {
      setSel(null);
      router.refresh();
    }
  };
  // Przyszedł / nie przyszedł / cofnij: ten sam mechanizm co w Recepcji.
  const attend = async (action: "confirm" | "noshow" | "undo", b: Bk) => {
    const r = await fetch("/api/admin/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ids: [b.id] }) });
    const d = await r.json().catch(() => ({}));
    const ok = { confirm: "Zaznaczono: przyszedł", noshow: "Zaznaczono: nie przyszedł", undo: "Cofnięto" }[action];
    setMsg(d.ok ? ok : `Nie można: ${d.refused?.[0]?.reason ?? "błąd"}`);
    if (d.ok) {
      setSel(b.onsiteDue ? { ...b, onsiteDue: false, checkedIn: action === "confirm", status: action === "confirm" ? "PAID" : "CANCELLED" } : { ...b, checkedIn: action === "confirm", status: action === "noshow" ? "NO_SHOW" : action === "undo" ? "PAID" : b.status === "NO_SHOW" ? "PAID" : b.status });
      router.refresh();
    }
  };

  return (
    <div className={`daycal${sel || walk ? " sel" : ""}`}>
      <style>{`.daycal { display: grid; grid-template-columns: minmax(0,1fr); gap: 16px; } @media (min-width: 1100px) { .daycal.sel { grid-template-columns: minmax(0,1fr) 320px; } }`}</style>
      <div style={{ display: "grid", gap: 16, minWidth: 0, alignContent: "start" }}>
      <button className="btn-white" type="button" style={{ justifySelf: "start", height: 48 }} onClick={() => { setSel(null); setMsg(null); setWalk(true); }}>+ Dodaj rezerwację (gość na miejscu)</button>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px", fontSize: 13, color: "#bbb", alignItems: "center" }}>
        {LEGEND.map(([label, bg, bd]) => (
          <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <i style={{ width: 14, height: 14, borderRadius: 4, background: bg, border: `1px solid ${bd}` }} />
            {label}
          </span>
        ))}
        <span style={{ flexBasis: "100%", height: 0 }} />
        {Object.values(CHANNEL).map(([label, c]) => (
          <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <i style={{ width: 5, height: 16, borderRadius: 3, background: c }} />
            {label}
          </span>
        ))}
        <span style={{ color: "var(--muted)" }}>Puste pole = termin wolny i widoczny dla klientów na stronie.</span>
      </div>
      <div style={{ overflowX: "auto", border: "1px solid var(--line)", borderRadius: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: `60px repeat(${sims.length}, minmax(130px, 1fr))`, minWidth: 60 + sims.length * 130 }}>
          <div style={{ borderBottom: "1px solid var(--line)" }} />
          {sims.map((s) => (
            <div key={s.id} style={{ padding: "12px 10px", fontSize: 13, borderBottom: "1px solid var(--line)", borderLeft: "1px solid var(--line)", color: s.active ? "#fff" : "var(--dim)" }}>
              {s.name}
              {!s.active && <small style={{ display: "block" }}>nieaktywne</small>}
            </div>
          ))}
          <div style={{ position: "relative", height: totalMin * PX_PER_MIN }}>
            {hours.map((t) => (
              <span key={t} style={{ position: "absolute", top: ((t - o) / 60000) * PX_PER_MIN - 7, right: 8, fontSize: 11, color: "var(--muted)" }}>
                {new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }).format(t)}
              </span>
            ))}
          </div>
          {sims.map((s) => (
            <div key={s.id} style={{ position: "relative", height: totalMin * PX_PER_MIN, borderLeft: "1px solid var(--line)", background: s.active ? "transparent" : "repeating-linear-gradient(45deg, #080808 0 8px, #0d0d0d 8px 16px)" }}>
              {hours.map((t) => (
                <div key={t} style={{ position: "absolute", left: 0, right: 0, top: ((t - o) / 60000) * PX_PER_MIN, borderTop: "1px solid rgba(255,255,255,.04)" }} />
              ))}
              {now > o && now < c && <div style={{ position: "absolute", left: 0, right: 0, top: ((now - o) / 60000) * PX_PER_MIN, borderTop: "1px solid var(--red)", zIndex: 2 }} />}
              {live
                .filter((b) => b.simulatorId === s.id)
                .map((b) => {
                  const top = ((new Date(b.start).getTime() - o) / 60000) * PX_PER_MIN;
                  const h = ((new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000) * PX_PER_MIN;
                  const dead = ["CANCELLED", "REFUNDED", "NO_SHOW"].includes(b.status);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => { setWalk(false); setSel(b); }}
                      style={{
                        position: "absolute", left: 4, right: 4, top, height: Math.max(h - 2, 22), borderRadius: 8, padding: "5px 8px", textAlign: "left", cursor: "pointer", overflow: "hidden",
                        border: `1px solid ${b.checkedIn ? "rgba(61,220,132,.6)" : b.status === "PENDING" ? "rgba(255,200,0,.5)" : dead ? "rgba(255,42,42,.3)" : "rgba(255,255,255,.25)"}`,
                        background: dead ? "rgba(255,42,42,.06)" : b.status === "PENDING" ? "rgba(255,200,0,.08)" : b.checkedIn ? "rgba(61,220,132,.14)" : "rgba(255,255,255,.1)",
                        opacity: dead ? 0.5 : 1, fontSize: 12, lineHeight: 1.25, color: "#fff",
                        boxShadow: `inset 4px 0 0 ${CHANNEL[b.channel ?? "ONLINE"]?.[1] ?? "transparent"}`, paddingLeft: 11,
                      }}
                    >
                      <b style={{ fontWeight: 500 }}>{b.time}</b> {b.name}
                      <small style={{ display: "block", color: "#aaa" }}>{b.checkedIn ? "Na miejscu" : b.onsiteDue ? "Płaci na miejscu" : b.status === "PENDING" && b.hold ? `Płaci, trzymamy do ${fmt(b.hold)}` : STATUS[b.status] ?? b.status}<span style={{ color: CHANNEL[b.channel ?? "ONLINE"]?.[1] }}> · {CHANNEL[b.channel ?? "ONLINE"]?.[0]}</span></small>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
      {gone.length > 0 && (
        <details style={{ border: "1px solid var(--line)", borderRadius: 14, padding: "12px 16px", fontSize: 14 }}>
          <summary style={{ cursor: "pointer", color: "#bbb" }} onClick={() => setMsg(null)}>Odwołane i nieopłacone tego dnia ({gone.length}). Te terminy są już wolne.</summary>
          <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0", display: "grid", gap: 8 }}>
            {gone.map((b) => (
              <li key={b.id} style={{ display: "flex", gap: 12, flexWrap: "wrap", color: "#999" }}>
                <b style={{ fontWeight: 500, color: "#ccc" }}>{b.time}</b>
                <span>{sims.find((x) => x.id === b.simulatorId)?.name}</span>
                <span>{b.name}</span>
                <span>{b.status === "PENDING" ? "Nie zapłacił na czas" : STATUS[b.status] ?? b.status}{b.paid ? " · był opłacony" : ""}</span>
                <span>{b.phone}</span>
                {b.status === "CANCELLED" && b.paid && !b.refunded && new Date(b.start).getTime() > now && (
                  <button type="button" className="btn-ghost" style={{ padding: "4px 12px", fontSize: 13 }} onClick={() => act({ action: "restore", id: b.id })}>Przywróć</button>
                )}
              </li>
            ))}
          </ul>
          {!sel && msg && <p className="ok" style={{ marginTop: 10 }}>{msg}</p>}
        </details>
      )}
      </div>
      {walk && !sel && <WalkIn open={open} close={close} rides={live} sims={sims.filter((x) => x.active)} onClose={() => setWalk(false)} onDone={(m) => { setWalk(false); setMsg(m); router.refresh(); }} />}
      {sel && (
        <div className="glass" style={{ padding: 20, display: "grid", gap: 12, alignContent: "start", position: "sticky", top: 70, alignSelf: "start" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <b style={{ letterSpacing: ".16em" }}>{sel.code}</b>
            <button type="button" onClick={() => setSel(null)} style={{ background: "none", border: 0, cursor: "pointer", color: "#aaa" }} aria-label="Zamknij">✕</button>
          </div>
          <span className={`pill ${sel.status}`} style={{ justifySelf: "start" }}>{STATUS[sel.status] ?? sel.status}</span>
          <div style={{ fontSize: 14, display: "grid", gap: 4 }}>
            <span>{sel.name}</span>
            {sel.phone && sel.phone !== "-" && <span style={{ color: "#aaa" }}>{sel.phone}</span>}
            {!sel.email.endsWith(".invalid") && <span style={{ color: "#aaa", wordBreak: "break-all" }}>{sel.email}</span>}
            {canRefund && <span>{(sel.price / 100).toFixed(2)} zł</span>}
            <span style={{ color: CHANNEL[sel.channel ?? "ONLINE"]?.[1] }}>Źródło: {CHANNEL[sel.channel ?? "ONLINE"]?.[0]}</span>
            {sel.note && <span style={{ color: "#aaa" }}>Notatka: {sel.note}</span>}
          </div>
          {sel.onsiteDue && (
            <div style={{ display: "grid", gap: 8 }}>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>
                Płatność na miejscu: <b style={{ color: "#fff" }}>{(sel.price / 100).toFixed(2)} zł</b> (jeszcze nie zapłacone)
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="btn-white" type="button" onClick={() => attend("confirm", sel)}>Przyszedł i zapłacił</button>
                <button className="btn-ghost" type="button" onClick={() => attend("noshow", sel)}>Nie przyszedł</button>
              </div>
            </div>
          )}
          {["PAID", "COMPLETED", "NO_SHOW"].includes(sel.status) && (
            <div style={{ display: "grid", gap: 8 }}>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>
                Obecność: <b style={{ color: sel.checkedIn ? "#3ddc84" : sel.status === "NO_SHOW" ? "#ff5a5a" : "#fff" }}>{sel.checkedIn ? "przyszedł" : sel.status === "NO_SHOW" ? "nie przyszedł" : "jeszcze nie zaznaczono"}</b>
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className={sel.checkedIn ? "btn-ghost" : "btn-white"} type="button" disabled={sel.checkedIn} onClick={() => attend("confirm", sel)}>Przyszedł</button>
                <button className="btn-ghost" type="button" disabled={sel.status === "NO_SHOW"} onClick={() => attend("noshow", sel)}>Nie przyszedł</button>
              </div>
              {(sel.checkedIn || sel.status === "NO_SHOW") && (
                <button type="button" onClick={() => attend("undo", sel)} style={{ background: "none", border: 0, color: "#aaa", textDecoration: "underline", cursor: "pointer", fontSize: 13, justifySelf: "start", padding: 0 }}>Cofnij zaznaczenie</button>
              )}
            </div>
          )}
          {canRefund && sel.status === "PAID" && (() => {
            const group = sel.groupId ? bookings.filter((x) => x.groupId === sel.groupId && x.status === "PAID") : [];
            const amount = refund ? Math.round(parseFloat(refund.replace(",", ".")) * 100) : undefined;
            const groupTotal = group.reduce((s, x) => s + x.price, 0);
            return (
              <div style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                {group.length > 1 && (
                  <p style={{ margin: 0, fontSize: 13, color: "#ffcf6b" }}>
                    Ta rezerwacja ma {group.length} stanowiska z jednej płatności ({group.map((x) => sims.find((s) => s.id === x.simulatorId)?.name ?? x.simulatorId).join(", ")}), razem {(groupTotal / 100).toFixed(2)} zł.
                  </p>
                )}
                <label style={{ fontSize: 13, color: "var(--muted)" }} htmlFor="refund">Zwrot (zł), puste = cała kwota{group.length > 1 ? " (całej rezerwacji albo tego stanowiska, zależnie od przycisku)" : ""}</label>
                <input id="refund" className="input" inputMode="decimal" value={refund} onChange={(e) => setRefund(e.target.value)} style={{ height: 44 }} />
                {group.length > 1 && (
                  <button className="btn-white" type="button" disabled={busy} onClick={() => confirm(`Odwołać całą rezerwację (${group.length} stanowiska) i zwrócić ${amount !== undefined ? (amount / 100).toFixed(2) : (groupTotal / 100).toFixed(2)} zł jednym zwrotem?`) && act({ action: "cancel-group", id: sel.id, refund: amount })}>
                    Odwołaj całą rezerwację ({group.length} stanowiska)
                  </button>
                )}
                <button className="btn-ghost" type="button" disabled={busy} onClick={() => act({ action: "cancel", id: sel.id, refund: amount })}>
                  {group.length > 1 ? "Odwołaj tylko to stanowisko" : "Odwołaj i zwróć"}
                </button>
              </div>
            );
          })()}
          {msg && <p className="ok">{msg}</p>}
        </div>
      )}
    </div>
  );
}

const DURS = [15, 30, 60, 90, 120];
const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(new Date(iso));

/** Gość „z buta”: rezerwacja od ręki przy ladzie. */
function WalkIn({ open, close, rides, sims, onClose, onDone }: { open: string; close: string; rides: Bk[]; sims: { id: string; name: string }[]; onClose: () => void; onDone: (msg: string) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  const [dur, setDur] = useState(30);
  const o = new Date(open).getTime();
  const c = new Date(close).getTime();
  const step = 5 * 60_000;
  const nowStart = Math.floor(Date.now() / step) * step;
  const times: number[] = [];
  for (let t = o; t + dur * 60_000 <= c; t += step) times.push(t);
  const [start, setStart] = useState<number>(() => (nowStart >= o && nowStart < c ? nowStart : o));
  const [f, setF] = useState({ first: "", last: "", phone: "", email: "" });
  // Zajęte godziny dla wybranych stanowisk (z przerwą po każdej jeździe, jak na stronie).
  const taken = (t: number) =>
    rides.some((b) => {
      if (!ids.includes(b.simulatorId)) return false;
      const bs = new Date(b.start).getTime();
      const be = new Date(b.end).getTime();
      return bs < t + dur * 60_000 + bufferAfter(dur) * 60_000 && be + bufferAfter((be - bs) / 60_000) * 60_000 > t;
    });
  const [paid, setPaid] = useState(true);
  const [arrived, setArrived] = useState(true);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [price, setPrice] = useState<{ list: number; total: number; codeApplied?: boolean; codeValid?: boolean | null; codePercent?: number } | null>(null);
  const [code, setCode] = useState("");
  // Godzina sama przeskakuje na najbliższy wolny termin dla wybranych stanowisk i czasu jazdy.
  useEffect(() => {
    if (!ids.length || !times.length || !taken(start)) return;
    const next = times.find((t) => t >= start && !taken(t)) ?? times.find((t) => !taken(t));
    if (next !== undefined) setStart(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(","), dur]);
  useEffect(() => {
    if (!ids.length) return setPrice(null);
    fetch(`/api/quote?sims=${ids.join(",")}&duration=${dur}&day=${dayOf(open)}&panel=1${code.trim() ? `&code=${encodeURIComponent(code.trim())}` : ""}`).then((r) => r.json()).then((q) => setPrice(q?.total != null ? q : null)).catch(() => setPrice(null));
  }, [ids, dur, open, code]);
  const ERR: Record<string, string> = { slot_taken: "To stanowisko jest w tym czasie zajęte. Wybierz inną godzinę albo stanowisko.", closed: "Ta godzina wychodzi poza godziny otwarcia.", need_contact: "Do linku płatności potrzebny jest telefon i e-mail.", too_soon: "Na zapłatę linkiem jest za mało czasu. Wybierz „Zapłacone na miejscu”.", invalid: "Sprawdź dane (imię, telefon, e-mail)." };
  const save = async () => {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/admin/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "walkin", simulatorIds: ids, start: new Date(start).toISOString(), durationMin: dur, firstName: f.first, lastName: f.last, phone: f.phone, email: f.email, paid, arrived, discountCode: price?.codeApplied ? code.trim() : null, price: paid && custom.trim() ? Math.round(parseFloat(custom.replace(",", ".")) * 100) : undefined }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(ERR[d.error] ?? "Nie udało się zapisać. Spróbuj ponownie.");
    onDone(paid ? `Dodano: ${d.codes?.join(", ")}, ${(d.total / 100).toFixed(2)} zł zapłacone na miejscu` : `Dodano: ${d.codes?.join(", ")}, klient dostał link do zapłaty`);
  };
  const past = start < Date.now();
  const lbl = { fontSize: 13, color: "var(--muted)" } as const;
  return (
    <div className="glass" style={{ padding: 20, display: "grid", gap: 12, alignContent: "start", position: "sticky", top: 70, alignSelf: "start" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b>Gość na miejscu</b>
        <button type="button" onClick={onClose} style={{ background: "none", border: 0, cursor: "pointer", color: "#aaa" }} aria-label="Zamknij">✕</button>
      </div>
      <span style={lbl}>Stanowiska</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {sims.map((s) => {
          const on = ids.includes(s.id);
          return (
            <button key={s.id} type="button" onClick={() => setIds(on ? ids.filter((x) => x !== s.id) : [...ids, s.id])} style={{ height: 36, padding: "0 12px", borderRadius: 999, border: `1px solid ${on ? "#fff" : "var(--line-2)"}`, background: on ? "#fff" : "transparent", color: on ? "#000" : "#fff", font: "inherit", fontSize: 13, cursor: "pointer" }}>{s.name}</button>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <label style={{ display: "grid", gap: 6, minWidth: 0 }}><span style={lbl}>Start</span>
          <select className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} value={start} onChange={(e) => setStart(Number(e.target.value))}>
            {times.map((t) => <option key={t} value={t} disabled={taken(t)}>{fmt(new Date(t).toISOString())}{t === nowStart ? " (teraz)" : ""}{taken(t) ? " zajęte" : ""}</option>)}
          </select>
        </label>
        <label style={{ display: "grid", gap: 6, minWidth: 0 }}><span style={lbl}>Czas jazdy</span>
          <select className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} value={dur} onChange={(e) => setDur(Number(e.target.value))}>
            {DURS.map((d) => <option key={d} value={d}>{d} min</option>)}
          </select>
        </label>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <input className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} placeholder="Imię" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} />
        <input className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} placeholder="Nazwisko" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} />
      </div>
      <input className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} placeholder={paid ? "Telefon (opcjonalnie)" : "Telefon"} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <input className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} placeholder={paid ? "E-mail (opcjonalnie)" : "E-mail"} inputMode="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <button type="button" className={paid ? "btn-white" : "btn-ghost"} onClick={() => setPaid(true)}>Płaci na miejscu</button>
        <button type="button" className={!paid ? "btn-white" : "btn-ghost"} onClick={() => setPaid(false)}>Link SMS/mail</button>
      </div>
      {paid && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, alignItems: "center" }}>
          <input className="input" style={{ height: 44, width: "100%", minWidth: 0, boxSizing: "border-box" }} inputMode="decimal" placeholder="Inna kwota (zł)" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={arrived} onChange={(e) => setArrived(e.target.checked)} /> Przyszedł
          </label>
        </div>
      )}
      <input className="input" style={{ height: 44 }} placeholder="Kod rabatowy (opcjonalnie)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      {code.trim() && price && (price.codeValid ? <span style={{ fontSize: 12, color: "#9ff0c0" }}>Kod działa{price.codePercent ? ` −${price.codePercent}%` : ""}</span> : <span style={{ fontSize: 12, color: "#ff8a80" }}>Kod nie działa</span>)}
      {past && <span style={{ fontSize: 12, color: "#ffc94d" }}>Ta godzina już minęła: rezerwacja zostanie dopisana wstecz i policzona w statystykach tego dnia.</span>}
      {price && (
        <span style={{ fontSize: 15 }}>
          Do zapłaty: {custom.trim() && paid ? <b>{custom} zł</b> : null}{!(custom.trim() && paid) && price.total !== price.list && <s style={{ color: "#999", marginRight: 6 }}>{(price.list / 100).toFixed(2)} zł</s>}{!(custom.trim() && paid) && <b>{(price.total / 100).toFixed(2)} zł</b>}
        </span>
      )}
      <span style={{ fontSize: 12, color: "var(--muted)" }}>{paid ? "Pole „Inna kwota” zostaw puste, jeśli gość płacił wg cennika." : "Termin czeka na zapłatę, klient dostaje link SMS-em i mailem."}</span>
      {err && <p className="err" style={{ margin: 0 }}>{err}</p>}
      <button className="btn-white" type="button" disabled={busy || !ids.length || f.first.trim().length < 1} onClick={save}>{busy ? "Zapisuję…" : "Dodaj rezerwację"}</button>
    </div>
  );
}
