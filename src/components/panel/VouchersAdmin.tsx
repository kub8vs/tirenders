"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";

type Sim = { id: string; name: string; prices: Record<number, number> };
type Row = {
  id: string; code: string; title: string; recipient: string; message: string | null; buyer: string; email: string; phone: string;
  price: number; value: number; balance: number; kind: string; status: string; source: string; created: string; validUntil: string;
  uses: { amount: number; note: string; at: string }[];
  doc: string | null; docError: string | null;
};
const zl = (gr: number) => `${(gr / 100).toLocaleString("pl-PL", { minimumFractionDigits: gr % 100 ? 2 : 0, maximumFractionDigits: 2 })} zł`;
const day = (iso: string) => new Date(iso).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });
const STATUS: Record<string, [string, string]> = { ACTIVE: ["aktywny", "PAID"], USED: ["wykorzystany", "COMPLETED"], CANCELLED: ["anulowany", "CANCELLED"] };
const DURS = [15, 30, 60, 90, 120];

export default function VouchersAdmin({ owner, q, sims, amounts, fee, codes, stats, list }: { owner: boolean; q: string; sims: Sim[]; amounts: number[]; fee: number; codes: { code: string; percent: number | null; amountOff: number | null }[]; stats: { count: number; price: number; balance: number }; list: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ kind: "SIM", sim: sims[0]?.id ?? "", dur: 30, amount: "200", recipient: "", message: "", name: "", email: "", phone: "", disc: "none", code: "", price: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; id?: string } | null>(null);
  const [exp, setExp] = useState<string | null>(null);

  const s = sims.find((x) => x.id === f.sim);
  const value = f.kind === "SIM" ? (s?.prices[f.dur] ?? 0) : Math.round(Number(f.amount.replace(",", ".")) * 100) || 0;

  const full = value + fee;
  const dc = codes.find((c) => c.code === f.code.trim().toUpperCase());
  const toPay =
    f.disc === "price" && f.price.trim() !== ""
      ? Math.round(Number(f.price.replace(",", ".")) * 100) || 0
      : f.disc === "code" && dc
        ? Math.max(0, dc.percent ? Math.round((full * (100 - dc.percent)) / 100) : full - (dc.amountOff ?? 0))
        : full;
  const discOk = f.disc === "none" || (f.disc === "code" ? !!dc : f.price.trim() !== "" && !Number.isNaN(Number(f.price.replace(",", "."))));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "create",
        kind: f.kind,
        simulatorId: f.kind === "SIM" ? f.sim : null,
        durationMin: f.kind === "SIM" ? f.dur : null,
        amount: f.kind === "AMOUNT" ? Number(f.amount.replace(",", ".")) : null,
        recipient: f.recipient,
        message: f.message || null,
        buyerName: f.name,
        buyerEmail: f.email,
        buyerPhone: f.phone,
        discountCode: f.disc === "code" ? f.code.trim() : null,
        price: f.disc === "price" ? Number(f.price.replace(",", ".")) : null,
      }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: `Voucher ${d.code} dodany${f.email ? ", wysłany mailem" : ""}.`, id: d.id });
      setF({ ...f, recipient: "", message: "", name: "", email: "", phone: "", disc: "none", code: "", price: "" });
      router.refresh();
    } else setMsg({ ok: false, text: d.error === "bad_code" ? "Ten kod rabatowy nie działa." : d.error === "amount" ? "Zła kwota." : "Sprawdź pola (imię obdarowanego min. 2 znaki, kupujący min. 3 znaki, poprawny e-mail)." });
  }

  async function act(action: "resend" | "cancel", v: Row) {
    if (action === "cancel" && !confirm(`Anulować voucher ${v.code}? Nie będzie można go użyć.`)) return;
    const r = await fetch("/api/admin/vouchers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, id: v.id }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) alert(d.error === "no_email" ? "Ten voucher nie ma adresu e-mail." : "Nie udało się.");
    else if (action === "resend") alert("Wysłano ponownie.");
    router.refresh();
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <div className="kpis" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        <div className="glass" style={{ padding: 16 }}><small style={{ color: "var(--muted)" }}>Sprzedane vouchery</small><b style={{ display: "block", fontSize: 26 }}>{stats.count}</b></div>
        <div className="glass" style={{ padding: 16 }}><small style={{ color: "var(--muted)" }}>Wartość sprzedaży</small><b style={{ display: "block", fontSize: 26 }}>{zl(stats.price)}</b></div>
        <div className="glass" style={{ padding: 16 }}><small style={{ color: "var(--muted)" }}>Do wykorzystania (saldo)</small><b style={{ display: "block", fontSize: 26 }}>{zl(stats.balance)}</b></div>
      </div>

      <div>
        <button className="btn-white" type="button" onClick={() => setOpen(!open)} style={{ height: 48, padding: "0 20px" }}>
          {open ? "Zamknij" : "+ Sprzedaj voucher w salonie"}
        </button>
      </div>

      {open && (
        <form onSubmit={create} className="glass" style={{ padding: 22, display: "grid", gap: 14 }}>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>Klient płaci na miejscu. Do ceny doliczamy {zl(fee)} za zakup w salonie. Jeśli podasz e-mail, klient dostanie PDF mailem. PDF możesz też od razu wydrukować.</p>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="v-kind">Rodzaj</label>
              <select id="v-kind" className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                <option value="SIM">Na symulator</option>
                <option value="AMOUNT">Kwotowy</option>
              </select>
            </div>
            {f.kind === "SIM" ? (
              <>
                <div className="field">
                  <label htmlFor="v-sim">Symulator</label>
                  <select id="v-sim" className="input" value={f.sim} onChange={(e) => setF({ ...f, sim: e.target.value })}>
                    {sims.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="v-dur">Czas jazdy</label>
                  <select id="v-dur" className="input" value={f.dur} onChange={(e) => setF({ ...f, dur: Number(e.target.value) })}>
                    {DURS.filter((d) => s?.prices[d]).map((d) => <option key={d} value={d}>{d} min · {zl(s!.prices[d])}</option>)}
                  </select>
                </div>
              </>
            ) : (
              <div className="field">
                <label htmlFor="v-amt">Kwota (zł)</label>
                <input id="v-amt" className="input" inputMode="decimal" list="v-amts" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[^\d,.]/g, "") })} />
                <datalist id="v-amts">{amounts.map((a) => <option key={a} value={a} />)}</datalist>
              </div>
            )}
            <div className="field"><label htmlFor="v-rec">Dla kogo (imię na voucherze)</label><input id="v-rec" className="input" maxLength={40} value={f.recipient} onChange={(e) => setF({ ...f, recipient: e.target.value })} required /></div>
            <div className="field" style={{ gridColumn: "1 / -1" }}><label htmlFor="v-msg">Życzenia (opcjonalnie)</label><input id="v-msg" className="input" maxLength={200} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
            <div className="field"><label htmlFor="v-name">Kupujący: imię i nazwisko</label><input id="v-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
            <div className="field"><label htmlFor="v-email">E-mail (opcjonalnie)</label><input id="v-email" className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div className="field"><label htmlFor="v-phone">Telefon (opcjonalnie)</label><input id="v-phone" className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="v-disc">Rabat (np. dla rodziny)</label>
              <select id="v-disc" className="input" value={f.disc} onChange={(e) => setF({ ...f, disc: e.target.value })}>
                <option value="none">Bez rabatu</option>
                <option value="code">Kod rabatowy</option>
                <option value="price">Własna cena</option>
              </select>
            </div>
            {f.disc === "code" && (
              <div className="field">
                <label htmlFor="v-code">Kod rabatowy</label>
                <input id="v-code" className="input" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
                {f.code.trim() && <small style={{ color: dc ? "#9ff0c0" : "#ff8a80" }}>{dc ? `Kod działa${dc.percent ? ` −${dc.percent}%` : ` −${zl(dc.amountOff ?? 0)}`}` : "Nie ma takiego aktywnego kodu"}</small>}
              </div>
            )}
            {f.disc === "price" && (
              <div className="field">
                <label htmlFor="v-price">Cena do zapłaty (zł)</label>
                <input id="v-price" className="input" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/[^\d,.]/g, "") })} />
              </div>
            )}
          </div>
          <p style={{ margin: 0, fontSize: 15 }}>
            Wartość vouchera <b>{zl(value)}</b> + zakup w salonie <b>{zl(fee)}</b> = <b>{zl(full)}</b>
            {toPay !== full && <> · po rabacie <s style={{ color: "var(--muted)" }}>{zl(full)}</s></>}
            <br />Do zapłaty <b style={{ fontSize: 20 }}>{zl(toPay)}</b>
            {toPay !== full && <small style={{ color: "var(--muted)" }}> (voucher i tak jest na pełną wartość {zl(value)})</small>}
          </p>
          <div><button className="btn-white" type="submit" disabled={busy || !value || !f.recipient || !f.name || !discOk}>{busy ? "Zapisuję…" : "Zapisz (zapłacono na miejscu)"}</button></div>
          {msg && (
            <p className={msg.ok ? "ok" : "err"} style={{ margin: 0 }}>
              {msg.text} {msg.id && <a href={`/api/vouchers/${msg.id}/pdf`} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Otwórz PDF do druku</a>}
            </p>
          )}
        </form>
      )}

      <form method="get" style={{ display: "flex", gap: 8, maxWidth: 520 }}>
        <input name="q" className="input" defaultValue={q} placeholder="Szukaj: kod, imię, e-mail" />
        <button className="btn-ghost" type="submit" style={{ height: 52, flex: "none" }}>Szukaj</button>
      </form>

      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Kod</th><th>Voucher</th><th>Dla kogo</th><th>Kupujący</th><th>Saldo</th><th>Ważny do</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.map((v) => (
              <Fragment key={v.id}>
                <tr>
                  <td><b style={{ letterSpacing: ".06em", whiteSpace: "nowrap" }}>{v.code}</b><br /><small style={{ color: "var(--muted)" }}>{v.source === "SALON" ? "salon" : "strona"} · {day(v.created)}</small></td>
                  <td>{v.title}<br /><small style={{ color: "var(--muted)" }}>zapłacono {zl(v.price)}{v.doc ? ` · ${v.doc}` : v.docError ? ` · błąd Fakturowni: ${v.docError.slice(0, 120)}` : " · bez paragonu"}</small></td>
                  <td>{v.recipient}</td>
                  <td>{v.buyer}{v.email && <><br /><small style={{ color: "var(--muted)" }}>{v.email}</small></>}{v.phone && <><br /><small style={{ color: "var(--muted)" }}>{v.phone}</small></>}</td>
                  <td>{zl(v.balance)}{v.balance !== v.value && <><br /><small style={{ color: "var(--muted)" }}>z {zl(v.value)}</small></>}</td>
                  <td>{day(v.validUntil)}</td>
                  <td><span className={`pill ${STATUS[v.status]?.[1] ?? ""}`}>{STATUS[v.status]?.[0] ?? v.status}</span></td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <a className="chip" href={`/api/vouchers/${v.id}/pdf`} target="_blank" rel="noreferrer">PDF</a>{" "}
                    {v.email && v.status !== "CANCELLED" && <button className="chip" type="button" onClick={() => act("resend", v)}>Wyślij ponownie</button>}{" "}
                    {!!v.uses.length && <button className="chip" type="button" onClick={() => setExp(exp === v.id ? null : v.id)}>Historia</button>}{" "}
                    {owner && v.status === "ACTIVE" && <button className="chip" type="button" onClick={() => act("cancel", v)}>Anuluj</button>}
                  </td>
                </tr>
                {exp === v.id && (
                  <tr>
                    <td colSpan={8} style={{ background: "#0b0b0b" }}>
                      {v.message && <p style={{ margin: "0 0 8px", fontStyle: "italic" }}>„{v.message}”</p>}
                      {v.uses.map((u, i) => (
                        <div key={i} style={{ fontSize: 13 }}>{new Date(u.at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })} · {u.amount > 0 ? `wykorzystano ${zl(u.amount)}` : `zwrócono ${zl(-u.amount)}`}{u.note && ` · ${u.note}`}</div>
                      ))}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!list.length && <tr><td colSpan={8} style={{ color: "var(--muted)" }}>Brak voucherów.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
