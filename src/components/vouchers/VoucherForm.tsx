"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Lang } from "@/content/dict";

type Sim = { id: string; name: string; prices: Record<number, number> };
const DURS = [15, 30, 60, 90, 120];
const zl = (gr: number) => `${(gr / 100).toLocaleString("pl-PL", { minimumFractionDigits: gr % 100 ? 2 : 0, maximumFractionDigits: 2 })} zł`;

export default function VoucherForm({ lang, sims, amounts, min, max, msgMax }: { lang: Lang; sims: Sim[]; amounts: number[]; min: number; max: number; msgMax: number; phone: string }) {
  const t = <T,>(pl: T, en: T) => (lang === "en" ? en : pl);
  const [kind, setKind] = useState<"SIM" | "AMOUNT">("SIM");
  const [sim, setSim] = useState(sims[0]?.id ?? "");
  const [dur, setDur] = useState(30);
  const [amount, setAmount] = useState(200);
  const [custom, setCustom] = useState("");
  const [f, setF] = useState({ recipient: "", message: "", name: "", email: "", phone: "", terms: false });
  const [code, setCode] = useState({ text: "", ok: null as null | { code: string; percent: number | null; amountOff: number | null }, bad: false });
  const [inv, setInv] = useState({ on: false, nip: "", company: "", street: "", postCode: "", city: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const s = sims.find((x) => x.id === sim);
  const amt = custom ? Number(custom.replace(",", ".")) : amount;
  const price = useMemo(() => (kind === "SIM" ? (s?.prices[dur] ?? 0) : Math.round(amt * 100)), [kind, s, dur, amt]);
  const pay = code.ok ? Math.max(0, code.ok.percent ? Math.round((price * (100 - code.ok.percent)) / 100) : price - (code.ok.amountOff ?? 0)) : price;
  async function checkCode() {
    const c = code.text.trim();
    if (!c) return setCode({ text: "", ok: null, bad: false });
    const d = await fetch(`/api/vouchers/code?code=${encodeURIComponent(c)}`).then((r) => r.json()).catch(() => ({}));
    setCode({ text: c.toUpperCase(), ok: d.valid ? { code: d.code, percent: d.percent, amountOff: d.amountOff } : null, bad: !d.valid });
  }
  const amountOk = kind === "SIM" || (amt >= min && amt <= max);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!amountOk) return setErr(t(`Kwota od ${min} do ${max} zł.`, `Amount from ${min} to ${max} zł.`));
    setBusy(true);
    try {
      const r = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          simulatorId: kind === "SIM" ? sim : null,
          durationMin: kind === "SIM" ? dur : null,
          amount: kind === "AMOUNT" ? amt : null,
          recipient: f.recipient,
          message: f.message || null,
          buyerName: f.name,
          buyerEmail: f.email,
          buyerPhone: f.phone,
          terms: f.terms,
          discountCode: code.ok?.code ?? null,
          invoice: inv.on ? { nip: inv.nip, company: inv.company, street: inv.street, postCode: inv.postCode, city: inv.city, email: inv.email } : null,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.checkoutUrl) {
        window.location.href = d.checkoutUrl;
        return;
      }
      setErr(
        d.error === "payments_soon"
          ? t("Płatności online chwilowo nie działają. Zadzwoń do salonu.", "Online payments are unavailable right now. Please call the venue.")
          : d.error === "rate"
            ? t("Za dużo prób. Spróbuj za kilka minut.", "Too many attempts. Try again in a few minutes.")
            : d.error === "bad_code"
              ? t("Ten kod rabatowy nie działa.", "This discount code doesn't work.")
            : d.error === "free"
              ? t("Z tym kodem voucher byłby za darmo. Zadzwoń do salonu.", "With this code the voucher would be free. Please call the venue.")
            : d.error === "invoice"
              ? t("Sprawdź dane do faktury (NIP, adres, kod pocztowy).", "Check the invoice details (tax ID, address, postcode).")
            : d.error === "invalid" || d.error === "amount"
              ? t("Sprawdź pola formularza.", "Please check the form fields.")
              : t("Coś poszło nie tak. Spróbuj ponownie.", "Something went wrong. Please try again."),
      );
    } catch {
      setErr(t("Brak połączenia. Spróbuj ponownie.", "No connection. Please try again."));
    }
    setBusy(false);
  }

  const W = 436.535, H = 314.646;
  const box = (b: number[]) => ({ left: `${(b[0] / W) * 100}%`, top: `${(b[1] / H) * 100}%`, width: `${((b[2] - b[0]) / W) * 100}%`, height: `${((b[3] - b[1]) / H) * 100}%` });
  const fs = (pt: number) => `${(pt / W) * 100}cqw`;
  const until = new Date(); until.setFullYear(until.getFullYear() + 1);
  const untilTxt = new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" }).format(until);
  return (
    <>
    <form className="v-form" onSubmit={submit}>
      <div className="v-main">
        <section className="bk-step">
          <h2><span>01</span>{t("Rodzaj vouchera", "Voucher type")}</h2>
          <div className="v-kinds" role="radiogroup">
            <button type="button" role="radio" aria-checked={kind === "SIM"} className={`v-kind ${kind === "SIM" ? "on" : ""}`} onClick={() => setKind("SIM")}>
              <b>{t("Na symulator", "For a simulator")}</b>
              <small>{t("Konkretne stanowisko i czas jazdy", "A chosen rig and ride time")}</small>
            </button>
            <button type="button" role="radio" aria-checked={kind === "AMOUNT"} className={`v-kind ${kind === "AMOUNT" ? "on" : ""}`} onClick={() => setKind("AMOUNT")}>
              <b>{t("Kwotowy", "Amount")}</b>
              <small>{t("Do wykorzystania na dowolną jazdę", "Use on any ride")}</small>
            </button>
          </div>
        </section>

        {kind === "SIM" ? (
          <section className="bk-step">
            <h2><span>02</span>{t("Symulator i czas", "Simulator and time")}</h2>
            <div className="chips" role="radiogroup" aria-label={t("Symulator", "Simulator")}>
              {sims.map((x) => (
                <button type="button" role="radio" aria-checked={sim === x.id} key={x.id} className={`opt ${sim === x.id ? "on" : ""}`} onClick={() => setSim(x.id)}>
                  {x.name}
                </button>
              ))}
            </div>
            <div className="chips" role="radiogroup" aria-label={t("Czas", "Time")} style={{ marginTop: 12 }}>
              {DURS.filter((d) => s?.prices[d]).map((d) => (
                <button type="button" role="radio" aria-checked={dur === d} key={d} className={`opt ${dur === d ? "on" : ""}`} onClick={() => setDur(d)}>
                  <b>{d}</b> min · {zl(s!.prices[d])}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="bk-step">
            <h2><span>02</span>{t("Kwota", "Amount")}</h2>
            <div className="chips" role="radiogroup" aria-label={t("Kwota", "Amount")}>
              {amounts.map((a) => (
                <button type="button" role="radio" aria-checked={!custom && amount === a} key={a} className={`opt ${!custom && amount === a ? "on" : ""}`} onClick={() => { setAmount(a); setCustom(""); }}>
                  <b>{a}</b> zł
                </button>
              ))}
            </div>
            <div className="field" style={{ marginTop: 14, maxWidth: 260 }}>
              <label htmlFor="v-custom">{t(`Inna kwota (${min}–${max} zł)`, `Other amount (${min}–${max} zł)`)}</label>
              <input id="v-custom" className="input" inputMode="decimal" placeholder="np. 150" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d,.]/g, ""))} />
            </div>
          </section>
        )}

        <section className="bk-step">
          <h2><span>03</span>{t("Dla kogo", "Who is it for")}</h2>
          <div className="form-grid">
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="v-rec">{t("Imię osoby obdarowanej (będzie na voucherze)", "Recipient's name (printed on the voucher)")}</label>
              <input id="v-rec" className="input" maxLength={40} placeholder={t("np. Michał", "e.g. Michael")} value={f.recipient} onChange={(e) => setF({ ...f, recipient: e.target.value })} required minLength={2} />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="v-msg">{t("Życzenia (opcjonalnie)", "Message (optional)")}</label>
              <textarea id="v-msg" className="input" style={{ height: 110, padding: 14, resize: "vertical" }} maxLength={msgMax} placeholder={t("np. Wszystkiego najlepszego! Pokaż im, jak się jeździ.", "e.g. Happy birthday! Show them how it's done.")} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
              <small style={{ color: "var(--muted)", fontSize: 12 }}>{f.message.length}/{msgMax}</small>
            </div>
          </div>
        </section>

        <section className="bk-step">
          <h2><span>04</span>{t("Twoje dane", "Your details")}</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="v-name">{t("Imię i nazwisko", "Full name")}</label>
              <input id="v-name" className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={3} />
            </div>
            <div className="field">
              <label htmlFor="v-email">{t("E-mail (tu wyślemy voucher)", "Email (voucher goes here)")}</label>
              <input id="v-email" className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="v-phone">{t("Telefon (opcjonalnie)", "Phone (optional)")}</label>
              <input id="v-phone" className="input" type="tel" autoComplete="tel" placeholder="+48 …" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </div>
          </div>
          <label className="check" style={{ marginTop: 20 }}>
            <input type="checkbox" checked={inv.on} onChange={(e) => setInv({ ...inv, on: e.target.checked })} />
            <span>{t("Chcę fakturę VAT na firmę", "I need a VAT invoice for a company")}</span>
          </label>
          {inv.on && (
            <div className="form-grid" style={{ marginTop: 14 }}>
              {([["nip", t("NIP", "Tax ID (NIP)"), "off"], ["company", t("Nazwa firmy", "Company name"), "organization"], ["street", t("Ulica i numer", "Street"), "street-address"], ["postCode", t("Kod pocztowy", "Postcode"), "postal-code"], ["city", t("Miasto", "City"), "address-level2"], ["email", t("E-mail do faktury (opcjonalnie)", "Invoice email (optional)"), "email"]] as [keyof typeof inv, string, string][]).map(([k, label, ac]) => (
                <div className="field" key={k}>
                  <label htmlFor={`v-inv-${k}`}>{label}</label>
                  <input id={`v-inv-${k}`} className="input" autoComplete={ac} inputMode={k === "nip" || k === "postCode" ? "numeric" : undefined} value={String(inv[k])} onChange={(e) => setInv({ ...inv, [k]: e.target.value })} required={k !== "email"} />
                </div>
              ))}
              <p className="hint" style={{ gridColumn: "1 / -1", fontSize: 12.5 }}>{t("Fakturę wyślemy mailem zaraz po płatności.", "We e-mail the invoice right after payment.")}</p>
            </div>
          )}
          <label className="check" style={{ marginTop: 14 }}>
            <input type="checkbox" checked={f.terms} onChange={(e) => setF({ ...f, terms: e.target.checked })} required />
            <span>
              {t("Akceptuję ", "I accept the ")}
              <Link href="/regulamin" target="_blank">{t("regulamin", "terms")}</Link>
              {t(" i ", " and ")}
              <Link href="/polityka-prywatnosci" target="_blank">{t("politykę prywatności", "privacy policy")}</Link>.
            </span>
          </label>
        </section>
      </div>

      <aside className="v-side">
        <div className="vp-card">
          <p className="eyebrow" style={{ margin: 0 }}>{t("Podsumowanie", "Summary")}</p>
          <div className="v-preview">
            <small>VOUCHER 2REAL</small>
            <b>{f.recipient ? t(`Dla ${f.recipient}`, `For ${f.recipient}`) : t("Dla …", "For …")}</b>
            <span>{kind === "SIM" ? `${dur} min · ${s?.name ?? ""}` : amountOk ? zl(price) : "—"}</span>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="v-code">{t("Kod rabatowy (opcjonalnie)", "Discount code (optional)")}</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input id="v-code" className="input" style={{ flex: 1, minWidth: 0 }} value={code.text} onChange={(e) => setCode({ text: e.target.value.toUpperCase(), ok: null, bad: false })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); checkCode(); } }} onBlur={() => code.text && !code.ok && checkCode()} />
              <button type="button" className="btn-ghost" style={{ flex: "none", padding: "0 16px" }} onClick={checkCode} disabled={!code.text.trim()}>{t("Użyj", "Apply")}</button>
            </div>
            {code.ok && <small style={{ color: "#7ee08a" }}>{t("Kod działa", "Code applied")}: {code.ok.percent ? `−${code.ok.percent}%` : `−${zl(code.ok.amountOff ?? 0)}`}</small>}
            {code.bad && <small style={{ color: "#ff8a8a" }}>{t("Ten kod nie działa.", "This code doesn't work.")}</small>}
          </div>
          <div className="v-row"><span>{t("Do zapłaty", "Total")}</span><b>{amountOk ? (code.ok && pay !== price ? <><s style={{ opacity: 0.5, fontWeight: 400, marginRight: 8 }}>{zl(price)}</s>{zl(pay)}</> : zl(price)) : "—"}</b></div>
          <p className="v-note">{t("Kod i PDF dostaniesz mailem od razu po zapłacie. Ważny 12 miesięcy.", "You get the code and PDF by email right after payment. Valid 12 months.")}</p>
          {err && <p className="v-err" role="alert">{err}</p>}
          <button type="submit" className="btn-white" style={{ width: "100%", height: 58 }} disabled={busy || !amountOk}>
            {busy ? t("Przekierowuję…", "Redirecting…") : t("Kupuję i płacę", "Buy and pay")}
          </button>
        </div>
      </aside>
    </form>
    <section className="v-prev" aria-label={t("Podgląd vouchera", "Voucher preview")}>
      <h2>{t("Tak będzie wyglądał Twój voucher", "This is how your voucher will look")}</h2>
      <p>{t("Podgląd zmienia się na żywo, gdy wpisujesz dane powyżej. Kod i datę ważności nadamy po zakupie.", "The preview updates as you type above. The code and expiry date are set after purchase.")}</p>
      <div className="v-prev-pair">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vp-card" src="/img/voucher-przod.webp" alt={t("Przód vouchera", "Voucher front")} loading="lazy" />
        <div className="vp-card vp-back">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/voucher-tyl.webp" alt={t("Tył vouchera z Twoimi danymi", "Voucher back with your details")} loading="lazy" />
          <div className="vp-box" style={box([208.1, 108.6, 407.1, 146.6])}>
            <b style={{ fontSize: fs(13.5) }}>{(f.recipient || t("Imię i nazwisko", "Name")).toUpperCase()}</b>
            {f.message && <i style={{ fontSize: fs(6.2) }}>„{f.message.length > 110 ? f.message.slice(0, 110) + "…" : f.message}”</i>}
          </div>
          <div className="vp-box" style={box([193.7, 175.4, 407.1, 214.0])}>
            {kind === "SIM" ? (
              <b style={{ fontSize: fs(14) }}>{`${dur} MIN · ${(s?.name ?? "").toUpperCase()}`}</b>
            ) : (
              <>
                <b style={{ fontSize: fs(20), color: "#db1a1f" }}>{amountOk ? `${Math.round(amt)} ZŁ` : "— ZŁ"}</b>
                <i style={{ fontSize: fs(6.5), fontStyle: "normal" }}>na dowolne stanowisko</i>
              </>
            )}
          </div>
          <div className="vp-box" style={box([178.0, 242.8, 311.5, 280.1])}><b style={{ fontSize: fs(14) }}>2R-XXXX-XXXX</b></div>
          <div className="vp-box" style={box([320.7, 242.8, 407.1, 280.1])}><b style={{ fontSize: fs(12) }}>{untilTxt}</b></div>
        </div>
      </div>
      <style>{`
        .v-prev { margin-top: clamp(48px, 7vw, 96px); text-align: center; }
        .v-prev h2 { font-size: clamp(26px, 3vw, 40px); letter-spacing: -.02em; margin: 0 0 10px; }
        .v-prev p { color: var(--muted); margin: 0 auto 28px; max-width: 560px; }
        .v-prev-pair { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(14px, 2.4vw, 32px); }
        .vp-card { display: block; width: 100%; height: auto; border-radius: 8px; box-shadow: 0 24px 70px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08); }
        .vp-back { position: relative; container-type: inline-size; overflow: hidden; }
        .vp-back img { display: block; width: 100%; height: auto; }
        .vp-box { position: absolute; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #121214; line-height: 1.15; padding: 0 2%; box-sizing: border-box; overflow: hidden; }
        .vp-box b { font-weight: 800; font-style: italic; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; padding: 0 .2em; }
        .vp-box i { color: #4c4c52; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        @media (max-width: 760px) { .v-prev-pair { grid-template-columns: 1fr; } }
      `}</style>
    </section>
    </>
  );
}
