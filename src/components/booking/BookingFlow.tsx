"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BOOKING, GROUP_DISCOUNTS, OPENING_PROMO, PRICES, SIMULATORS, SITE, WHOLE_SALON_PERCENT, activeSims, groupPercent, promoPercent, simById, type SimDef } from "@/config/site";
import SalonPlan from "./SalonPlan";

type Slot = { start: string; free: string[] };
type Prefill = { name: string; email: string; phone: string } | null;
const splitName = (n = "") => { const [f = "", ...r] = n.trim().split(/\s+/); return { first: f, last: r.join(" ") }; };

const T = {
  pl: {
    step1: "Ile jedziesz?",
    longer: "Dłużej niż 120 min albo cały salon na wyłączność? Zadzwoń:",
    step2: "Kiedy?",
    pickHour: "Godzina",
    breakNote: "Między rezerwacjami robimy przerwę na przygotowanie stanowiska: po jeździe 15 min to 5 min, po 30 i 60 min to 10 min, po 90 i 120 min to 15 min.",
    closed: "zamknięte",
    step3: "O której?",
    noSlots: "Na ten dzień nie ma już wolnych terminów. Wybierz inny dzień.",
    loading: "Sprawdzam wolne terminy…",
    step4: "Wybierz stanowisko",
    promoTitle: "Jedziecie ekipą? Taniej.",
    promoLead: "Zaznacz kilka stanowisk na tę samą godzinę, a rabat naliczy się sam.",
    promoTiers: [GROUP_DISCOUNTS[0].pl, GROUP_DISCOUNTS[1].pl, "Cały salon, imprezy firmowe i prywatne"],
    promoNext: (n: number, p: number) => `Dobierz jeszcze ${n} ${n === 1 ? "stanowisko" : "stanowiska"}, a naliczy się rabat ${p}%.`,
    promoOn: (p: number) => `Rabat grupowy −${p}% naliczony.`,
    wholeSalon: "Cały salon na wyłączność rezerwujemy tylko telefonicznie. Zadzwoń na infolinię: obsługa zarezerwuje termin i wyśle Ci SMS-em link do płatności.",
    callUs: "Zadzwoń na infolinię",
    clear: "Wyczyść",
    groupDisc: "Rabat grupowy",
    codeWeaker: "Kod działa, ale rabat grupowy jest większy, więc liczymy grupowy.",
    rigs: "Stanowiska",
    pickTime: "Kliknij jedno albo kilka stanowisk (od 2 taniej). Niżej pokażemy godziny, kiedy są wolne.",
    step5: "Twoje dane",
    firstName: "Imię",
    lastName: "Nazwisko",
    email: "E-mail",
    phone: "Telefon (SMS z przypomnieniem)",
    code: "Kod rabatowy / voucher",
    apply: "Użyj",
    codeOk: "Kod działa",
    codeBad: "Ten kod nie działa albo wygasł",
    terms1: "Akceptuję ",
    terms2: "regulamin",
    terms3: ` i zasady odwołania: pełny zwrot przy odwołaniu co najmniej ${BOOKING.freeCancelHours} h przed, później już tylko zmiana terminu (aż do startu). Rozumiem, że przy usłudze na konkretny dzień i godzinę nie przysługuje 14-dniowe prawo odstąpienia (art. 38 pkt 12 ustawy o prawach konsumenta).`,
    summary: "Podsumowanie",
    pay: "Rezerwuję i płacę",
    paying: "Łączę z płatnością…",
    hold: "Po kliknięciu trzymamy ten termin 10 minut, aż zapłacisz.",
    methods: "Płatność obsługuje Tpay. „Przelew / inne” otwiera stronę Tpay z szybkim przelewem, Google Pay i innymi metodami.",
    inv: "Chcę fakturę VAT na firmę",
    invNip: "NIP",
    invCompany: "Nazwa firmy",
    invStreet: "Ulica i numer",
    invPost: "Kod pocztowy",
    invCity: "Miasto",
    invEmail: "E-mail do faktury (jeśli inny)",
    invHint: "Fakturę wyślemy mailem zaraz po płatności.",
    invBad: "Sprawdź NIP i dane firmy.",
    method: "Jak płacisz?",
    total: "Do zapłaty",
    discount: "Rabat",
    taken: "Ktoś był szybszy i zajął ten termin. Wybierz inną godzinę albo stanowisko.",
    tooMany: "Masz już kilka nieopłaconych rezerwacji. Dokończ płatność albo poczekaj 10 minut.",
    rate: "Za dużo prób w krótkim czasie. Odczekaj minutę i spróbuj ponownie.",
    invalid: "Sprawdź dane w formularzu.",
    server: "Coś poszło nie tak po naszej stronie. Spróbuj ponownie za chwilę.",
    busy: "Bardzo dużo osób rezerwuje w tej chwili. Kliknij jeszcze raz za kilka sekund.",
    paymentsSoon: "Płatności online uruchamiamy lada dzień. Do tego czasu zarezerwujesz telefonicznie: +48 511 019 640.",
    change: "zmień",
    min: "min",
    account: "Rezerwacja online wymaga bezpłatnego konta. Zaloguj się albo załóż konto, a potem wróć tutaj i dokończ rezerwację.",
    signin: "Zaloguj się",
    signup: "Załóż konto",
  },
  en: {
    step1: "How long are you driving?",
    longer: "Longer than 120 min or the whole venue to yourself? Call us:",
    step2: "When?",
    pickHour: "Time",
    breakNote: "Between bookings we take a short break to reset the rig: 5 min after a 15-min ride, 10 min after 30 or 60 min, 15 min after 90 or 120 min.",
    closed: "closed",
    step3: "What time?",
    noSlots: "No free slots left on this day. Pick another day.",
    loading: "Checking free slots…",
    step4: "Choose your rig",
    promoTitle: "Coming as a crew? It's cheaper.",
    promoLead: "Pick several rigs for the same time and the discount applies on its own.",
    promoTiers: [GROUP_DISCOUNTS[0].en, GROUP_DISCOUNTS[1].en, "Whole venue, company and private parties"],
    promoNext: (n: number, p: number) => `Add ${n} more ${n === 1 ? "rig" : "rigs"} to get ${p}% off.`,
    promoOn: (p: number) => `Group discount −${p}% applied.`,
    wholeSalon: "The whole venue is booked by phone only. Call our hotline: our team will book it and text you a payment link.",
    callUs: "Call our hotline",
    clear: "Clear",
    groupDisc: "Group discount",
    codeWeaker: "The code works, but the group discount is bigger, so we use that.",
    rigs: "Rigs",
    pickTime: "Tap one or more rigs (2+ is cheaper). Below we'll show when they're free.",
    step5: "Your details",
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    phone: "Phone (SMS reminder)",
    code: "Discount code / voucher",
    apply: "Apply",
    codeOk: "Code applied",
    codeBad: "This code doesn't work or has expired",
    terms1: "I accept the ",
    terms2: "terms",
    terms3: ` and the cancellation policy: full refund if cancelled at least ${BOOKING.freeCancelHours} h before, after that reschedule only (until the start). I understand there is no 14-day withdrawal right for a leisure service booked for a specific date and time.`,
    summary: "Summary",
    pay: "Book and pay",
    paying: "Connecting to payment…",
    hold: "Once you click, we hold this slot for 10 minutes while you pay.",
    methods: "Payments handled by Tpay. \"Bank transfer / other\" opens the Tpay page with bank transfer, Google Pay and more.",
    inv: "I need a VAT invoice for a company",
    invNip: "Tax ID (NIP)",
    invCompany: "Company name",
    invStreet: "Street and number",
    invPost: "Postcode",
    invCity: "City",
    invEmail: "Invoice e-mail (if different)",
    invHint: "We e-mail the invoice right after payment.",
    invBad: "Check the tax ID and company details.",
    method: "How do you pay?",
    total: "Total",
    discount: "Discount",
    taken: "Someone was faster and took this slot. Pick another time or rig.",
    tooMany: "You already have a few unpaid bookings. Finish paying or wait 10 minutes.",
    rate: "Too many attempts in a short time. Wait a minute and try again.",
    invalid: "Check the form details.",
    server: "Something went wrong on our side. Try again in a moment.",
    busy: "Lots of people are booking right now. Click again in a few seconds.",
    paymentsSoon: "Online payments go live any day now. Until then, book by phone: +48 511 019 640.",
    change: "change",
    min: "min",
    account: "Online booking needs a free account. Sign in or create one, then come back here to finish.",
    signin: "Sign in",
    signup: "Create account",
  },
};

const fmtDay = (d: string, l: string) => {
  const [y, m, dd] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, dd, 12));
  return {
    wd: new Intl.DateTimeFormat(l === "en" ? "en-GB" : "pl-PL", { weekday: "short", timeZone: "UTC" }).format(dt),
    day: dd,
    mon: new Intl.DateTimeFormat(l === "en" ? "en-GB" : "pl-PL", { month: "short", timeZone: "UTC" }).format(dt),
  };
};
const fmtTime = (iso: string) => new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: SITE.timezone }).format(new Date(iso));

/** Suma kontrolna NIP (to samo sprawdza serwer). */
function nipOk(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 10) return false;
  const sum = [6, 5, 7, 2, 3, 4, 5, 6, 7].reduce((s, x, i) => s + x * Number(d[i]), 0) % 11;
  return sum !== 10 && sum === Number(d[9]);
}

export default function BookingFlow({ lang, prefill, initialSim, initialCode, signedIn }: { lang: "pl" | "en"; prefill: Prefill; initialSim?: string; initialCode?: string; signedIn: boolean }) {
  const t = T[lang];
  const [duration, setDuration] = useState<number>(30);
  const [dates, setDates] = useState<{ date: string; open: boolean; hours?: string }[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [sims, setSims] = useState<string[]>(initialSim && simById(initialSim)?.status === "ACTIVE" ? [initialSim] : []);
  const toggleSim = (id: string) => setSims((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  // Cały salon można zaznaczyć, ale zapłacić online nie: rezerwuje go obsługa po telefonie (panel → Rezerwacja telefoniczna).
  const wholeSalon = sims.length >= activeSims().length;
  const [form, setForm] = useState({ first: splitName(prefill?.name).first, last: splitName(prefill?.name).last, email: prefill?.email ?? "", phone: prefill?.phone ?? "", code: (initialCode ?? "").toUpperCase().slice(0, 40), terms: false });
  const [quote, setQuote] = useState<{ list: number; discount: number; total: number; codeValid: boolean | null; codeApplied: boolean; codePercent?: number; groupPercent: number; promo?: boolean; voucher?: { code: string; kind: string; amount: number; error: string | null } | null } | null>(null);
  const [inv, setInv] = useState({ on: false, nip: "", company: "", street: "", postCode: "", city: "", email: "" });
  const invOk = !inv.on || (nipOk(inv.nip) && inv.company.trim().length > 1 && inv.street.trim().length > 1 && /^\d{2}-?\d{3}$/.test(inv.postCode.trim()) && inv.city.trim().length > 1 && (!inv.email || /\S+@\S+\.\S+/.test(inv.email)));
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"blik" | "card" | "gpay" | "apay" | "other">("blik");
  const [applePay, setApplePay] = useState(false);
  useEffect(() => setApplePay(typeof window !== "undefined" && "ApplePaySession" in window), []);
  // pokazujemy tylko metody włączone w Tpay
  const [enabled, setEnabled] = useState<string[]>(["blik"]);
  useEffect(() => {
    fetch("/api/tpay/methods")
      .then((r) => r.json())
      .then((d) => Array.isArray(d.methods) && d.methods.length && setEnabled(d.methods))
      .catch(() => {});
  }, []);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/availability")
      .then((r) => r.json())
      .then((d) => {
        setDates(d.dates);
        // Po zalogowaniu wracamy do tego, co klient już wybrał (czas, stanowiska, dzień, godzina).
        let saved: { duration?: number; sims?: string[]; date?: string; start?: string } | null = null;
        try {
          saved = JSON.parse(sessionStorage.getItem("bk-pick") ?? "null");
        } catch {}
        const okDate = saved?.date && d.dates.some((x: { date: string; open: boolean }) => x.date === saved!.date && x.open);
        if (saved && okDate) {
          if (saved.duration && (BOOKING.durations as readonly number[]).includes(saved.duration)) setDuration(saved.duration);
          if (saved.sims?.length) setSims(saved.sims.filter((x) => simById(x)?.status === "ACTIVE"));
          setDate(saved.date!);
          if (saved.start) setStart(saved.start);
        } else setDate(d.dates.find((x: { open: boolean }) => x.open)?.date ?? null);
      });
  }, []);

  const loadSlots = useCallback(() => {
    if (!date) return;
    setSlots(null);
    fetch(`/api/availability?date=${date}&duration=${duration}`)
      .then((r) => r.json())
      .then((d) => setSlots(d.slots ?? []));
  }, [date, duration]);
  useEffect(loadSlots, [loadSlots]);
  // Wolne terminy odświeżają się same co 5 minut i po powrocie do karty (bez migania listy).
  useEffect(() => {
    if (!date) return;
    const quiet = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/availability?date=${date}&duration=${duration}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => d.slots && setSlots(d.slots))
        .catch(() => {});
    };
    const t = setInterval(quiet, 5 * 60_000);
    document.addEventListener("visibilitychange", quiet);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", quiet);
    };
  }, [date, duration]);

  // wybrana godzina musi istnieć w nowych slotach; wybrane stanowisko musi być wtedy wolne
  const slot = useMemo(() => slots?.find((s) => s.start === start) ?? null, [slots, start]);
  useEffect(() => {
    if (slots && start && !slot) setStart(null);
  }, [slots, start, slot]);
  useEffect(() => {
    if (slot && sims.some((x) => !slot.free.includes(x))) setSims((cur) => cur.filter((x) => slot.free.includes(x)));
  }, [slot, sims]);

  // godziny, w których wybrane stanowisko jest zajęte, zostają widoczne, ale przygaszone
  const visibleSlots = slots ?? [];

  const refreshQuote = useCallback(
    (code?: string) => {
      if (!sims.length) return setQuote(null);
      const c = code ?? form.code;
      fetch(`/api/quote?sims=${sims.join(",")}&duration=${duration}${date ? `&day=${date}` : ""}${c ? `&code=${encodeURIComponent(c)}` : ""}`)
        .then((r) => r.json())
        .then(setQuote);
    },
    [sims, duration, form.code, date],
  );
  useEffect(() => {
    refreshQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sims.join(","), duration, date]);

  const price = (s: SimDef) => PRICES[s.priceGroup][duration as 15];
  const ready = !!(start && sims.length && form.first.trim().length > 1 && form.last.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && form.phone.replace(/\D/g, "").length >= 9 && form.terms && invOk);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy || wholeSalon) return;
    setBusy(true);
    setError(null);
    const body = JSON.stringify({ simulatorIds: sims, start, durationMin: duration, firstName: form.first, lastName: form.last, email: form.email, phone: form.phone, discountCode: quote?.codeApplied || (quote?.voucher && !quote.voucher.error) ? form.code : null, terms: true, lang, method, invoice: inv.on ? { nip: inv.nip, company: inv.company, street: inv.street, postCode: inv.postCode, city: inv.city, email: inv.email } : null });
    // Przy tłumie (otwarcie) serwer może chwilowo odpowiedzieć „zajęty”: próbujemy jeszcze dwa razy, w losowym odstępie.
    let res: Response | null = null;
    let d: { error?: string; checkoutUrl?: string } = {};
    for (let i = 0; i < 3; i++) {
      if (i) await new Promise((r) => setTimeout(r, 800 + Math.random() * 1700));
      res = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
      d = res ? await res.json().catch(() => ({})) : { error: "busy" };
      if (d.error !== "busy") break;
    }
    if (!res) res = new Response(null, { status: 503 });
    if (res.ok && d.checkoutUrl) {
      window.location.href = d.checkoutUrl;
      return;
    }
    setBusy(false);
    if (d.error === "slot_taken" || d.error === "closed") {
      setError(t.taken);
      setStart(null);
      loadSlots();
    } else if (d.error === "too_many_holds") setError(t.tooMany);
    else if (d.error === "rate") setError(t.rate);
    else if (d.error === "whole_salon") setError(t.wholeSalon);
    else if (d.error === "invalid") setError(t.invalid);
    else if (d.error === "busy") setError(t.busy);
    else if (d.error === "payments_soon") setError(t.paymentsSoon);
    else if (d.error === "voucher_used") setError(lang === "pl" ? "Ten voucher jest już wykorzystany." : "This voucher has already been used.");
    else if (d.error === "voucher_expired") setError(lang === "pl" ? "Ten voucher wygasł." : "This voucher has expired.");
    else if (d.error === "voucher_mismatch") setError(lang === "pl" ? "Voucher jest na inny symulator lub czas jazdy." : "The voucher is for a different simulator or ride time.");
    else setError(t.server);
  };

  const picked = sims.map((x) => simById(x)!).filter(Boolean);
  useEffect(() => {
    if (!date) return;
    try {
      sessionStorage.setItem("bk-pick", JSON.stringify({ duration, sims, date, start }));
    } catch {}
  }, [duration, sims, date, start]);
  // Dane i podsumowanie pokazujemy dopiero po wyborze stanowiska i godziny.
  const chosen = !!(start && sims.length);
  const finalRef = useRef<HTMLElement>(null);
  const wasChosen = useRef(false);
  useEffect(() => {
    if (chosen && !wasChosen.current) setTimeout(() => finalRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    wasChosen.current = chosen;
  }, [chosen]);
  const nActive = activeSims().length;
  // do końca promocji otwarcia nie pokazujemy rabatów grupowych, tylko −20% (kub 9.12)
  const promoWindow = Date.now() < new Date(`${OPENING_PROMO.to}T23:59:59+01:00`).getTime();
  const pct = groupPercent(sims.length, duration);
  // rabat pokazywany na kafelku stanowiska (przekreślona cena): promocja otwarcia w wybrany dzień,
  // a poza nią rabat grupowy, jaki byłby z tym stanowiskiem w koszyku
  const promoNow = date ? promoPercent(date) : promoWindow ? OPENING_PROMO.percent : 0;
  // kub 15.12: bez „podpowiadanego” rabatu na niewybranych kafelkach; rabat grupowy tylko na zaznaczonych.
  const tileDisc = (_s: SimDef) => promoNow; // rabat grupowy tylko w podsumowaniu, od sumy (kub 15.12)
  // następny próg rabatu dla wybranej długości jazdy: ile stanowisk brakuje i ile wtedy procent
  const nextTier = GROUP_DISCOUNTS.filter((t) => duration <= t.maxMin && duration >= t.minMin).find((t) => t.min > sims.length && t.min < nActive && t.percent > pct);

  return (
    <form className="bk" onSubmit={submit} noValidate>
      <div className="bk-main">
        <section className="bk-step">
          <h2>
            <span>01</span>
            {t.step1}
          </h2>
          <div className="chips" role="radiogroup" aria-label={t.step1}>
            {BOOKING.durations.map((d) => (
              <button type="button" role="radio" aria-checked={duration === d} key={d} className={`opt ${duration === d ? "on" : ""}`} onClick={() => setDuration(d)}>
                <b>{d}</b> {t.min}
              </button>
            ))}
          </div>
        </section>

        <section className="bk-step">
          <h2>
            <span>02</span>
            {t.step4}
          </h2>
          {!sims.length && <p className="hint">{promoWindow ? t.pickTime.replace(" (od 2 taniej)", "") : t.pickTime}</p>}
          {promoWindow ? (
          <div className="promo on promo-open">
            <div className="promo-head">
              <b>{lang === "pl" ? "Otwarcie 11–13 grudnia: wszystko −20%" : "Grand opening 11–13 December: everything −20%"}</b>
              <span>{lang === "pl" ? "Rabat nalicza się sam przy każdej rezerwacji na te dni, niezależnie od liczby stanowisk." : "Applied automatically to every booking on these days, however many rigs you pick."}</span>
            </div>
            {slot && sims.length > 1 && (
              <div className="promo-actions">
                <button type="button" className="btn-ghost" onClick={() => setSims([])}>
                  {t.clear}
                </button>
              </div>
            )}
          </div>
          ) : (
          <div className={`promo ${pct ? "on" : ""}`}>
            <div className="promo-head">
              <b>{t.promoTitle}</b>
              <span>{t.promoLead}</span>
            </div>
            <ol className="promo-tiers">
              {[GROUP_DISCOUNTS[0].percent, GROUP_DISCOUNTS[1].percent, WHOLE_SALON_PERCENT].map((p, i) => (
                <li key={p} className={`${pct === p ? "hit" : ""} ${i === 2 ? "big" : ""}`}>
                  <b>−{p}%</b>
                  <span>{t.promoTiers[i]}</span>
                  {i === 2 && (
                    <span className="tier-tel">
                      {SITE.groupPhones.map((n) => (
                        <a key={n} href={`tel:${n.replace(/\s/g, "")}`}>
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>
                          {n}
                        </a>
                      ))}
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <p className="promo-state">
              {pct ? t.promoOn(pct) : ""} {nextTier && sims.length > 0 ? t.promoNext(nextTier.min - sims.length, nextTier.percent) : ""}
            </p>
            {slot && sims.length > 1 && (
              <div className="promo-actions">
                <button type="button" className="btn-ghost" onClick={() => setSims([])}>
                  {t.clear}
                </button>
              </div>
            )}
          </div>
          )}
          <div className="bk-plan">
            <SalonPlan free={slot ? slot.free : null} selected={sims} onSelect={toggleSim} price={price} disc={tileDisc} lang={lang} />
          </div>
          {picked.length === 1 && <p className="hint" style={{ marginTop: 14 }}>{picked[0].body[lang]}</p>}
        </section>

        <section className="bk-step">
          <h2>
            <span>03</span>
            {t.step2}
          </h2>
          <div className="days" role="radiogroup" aria-label={t.step2}>
            {dates.map((d) => {
              const f = fmtDay(d.date, lang);
              return (
                <button type="button" role="radio" aria-checked={date === d.date} disabled={!d.open} key={d.date} className={`day ${date === d.date ? "on" : ""}`} onClick={() => setDate(d.date)}>
                  <small>{f.wd}</small>
                  <b>{f.day}</b>
                  <small>{d.open ? f.mon : t.closed}</small>
                  {d.open && d.hours && <small className="day-hours">{d.hours}</small>}
                </button>
              );
            })}
          </div>
          <p className="bk-sub">{t.pickHour}</p>
          <p className="bk-fine">{t.breakNote}</p>
          {slots === null ? (
            <p className="hint">{t.loading}</p>
          ) : visibleSlots.length === 0 ? (
            <p className="hint">{t.noSlots}</p>
          ) : (
            <div className="times" role="radiogroup" aria-label={t.step3}>
              {visibleSlots.map((x) => {
                const off = sims.some((q) => !x.free.includes(q));
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={start === x.start}
                    key={x.start}
                    className={`time ${start === x.start ? "on" : ""} ${off ? "dim" : ""}`}
                    disabled={off}
                    onClick={() => setStart(x.start)}
                    title={off ? (lang === "pl" ? "Wybrane stanowisko jest wtedy zajęte" : "Your rig is taken then") : `${x.free.length}`}
                  >
                    {fmtTime(x.start)}
                    <i>{x.free.length}/{SIMULATORS.filter((q) => q.status === "ACTIVE").length}</i>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {chosen && (
        <section className="bk-step bk-final" ref={finalRef}>
          <div className="bk-data">
          <h2>
            <span>04</span>
            {t.step5}
          </h2>
          {!signedIn && (
            <div className="glass" style={{ padding: 20, marginBottom: 16, display: "grid", gap: 12 }}>
              <p style={{ margin: 0 }}>{t.account}</p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="btn-white" href="/konto/logowanie?next=/rezerwacja" style={{ height: 48, padding: "0 22px" }}>{t.signin}</Link>
                <Link className="btn-ghost" href="/konto/logowanie?next=/rezerwacja&rejestracja=1" style={{ height: 48, padding: "0 22px" }}>{t.signup}</Link>
              </div>
            </div>
          )}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="bk-first">{t.firstName}</label>
              <input id="bk-first" className="input" autoComplete="given-name" value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="bk-last">{t.lastName}</label>
              <input id="bk-last" className="input" autoComplete="family-name" value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="bk-email">{t.email}</label>
              <input id="bk-email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="bk-phone">{t.phone}</label>
              <input id="bk-phone" className="input" type="tel" autoComplete="tel" placeholder="+48 …" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
          </div>
          <label className="check" style={{ marginTop: 20 }}>
            <input id="bk-inv" type="checkbox" checked={inv.on} onChange={(e) => setInv({ ...inv, on: e.target.checked })} />
            <span>{t.inv}</span>
          </label>
          {inv.on && (
            <div className="form-grid" style={{ marginTop: 14 }}>
              {([["nip", t.invNip, "off"], ["company", t.invCompany, "organization"], ["street", t.invStreet, "street-address"], ["postCode", t.invPost, "postal-code"], ["city", t.invCity, "address-level2"], ["email", t.invEmail, "email"]] as [keyof typeof inv, string, string][]).map(([k, label, ac]) => (
                <div className="field" key={k}>
                  <label htmlFor={`bk-inv-${k}`}>{label}</label>
                  <input id={`bk-inv-${k}`} className="input" autoComplete={ac} inputMode={k === "nip" || k === "postCode" ? "numeric" : undefined} value={String(inv[k])} onChange={(e) => setInv({ ...inv, [k]: e.target.value })} />
                </div>
              ))}
              <p className={inv.nip.replace(/\D/g, "").length === 10 && !nipOk(inv.nip) ? "err" : "hint"} style={{ gridColumn: "1 / -1", fontSize: 12.5 }}>
                {inv.nip.replace(/\D/g, "").length === 10 && !nipOk(inv.nip) ? t.invBad : t.invHint}
              </p>
            </div>
          )}
          <label className="check" style={{ marginTop: 14, fontSize: 12, lineHeight: 1.45, color: "rgba(255,255,255,.45)" }}>
            <input id="bk-terms" type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} />
            <span>
              {t.terms1}
              <Link href="/regulamin" target="_blank" style={{ textDecoration: "underline" }}>
                {t.terms2}
              </Link>
              {t.terms3}
            </span>
          </label>
          </div>

      <aside className="bk-side">
        <div className="bk-sum glass">
          <p className="eyebrow">{t.summary}</p>
          <dl>
            <div>
              <dt>{lang === "pl" ? "Czas" : "Duration"}</dt>
              <dd>{duration} min</dd>
            </div>
            <div>
              <dt>{lang === "pl" ? "Dzień" : "Day"}</dt>
              <dd>{date ? `${fmtDay(date, lang).wd} ${fmtDay(date, lang).day} ${fmtDay(date, lang).mon}` : "—"}</dd>
            </div>
            <div>
              <dt>{lang === "pl" ? "Godzina" : "Time"}</dt>
              <dd>{start ? fmtTime(start) : "—"}</dd>
            </div>
            <div>
              <dt>{picked.length > 1 ? `${t.rigs} (${picked.length})` : lang === "pl" ? "Stanowisko" : "Rig"}</dt>
              <dd>{picked.length ? picked.map((x) => x.name).join(", ") : "—"}</dd>
            </div>
            {!!quote?.discount && (
              <div className={quote.promo ? "sum-promo" : ""}>
                <dt>
                  {[
                    quote.groupPercent ? `${quote.promo ? (lang === "pl" ? "Otwarcie" : "Opening") : t.groupDisc} −${quote.groupPercent}%` : "",
                    quote.codeApplied ? `${lang === "pl" ? "kod" : "code"}${quote.codePercent ? ` −${quote.codePercent}%` : ""}` : "",
                  ]
                    .filter(Boolean)
                    .join(" + ") || t.discount}
                </dt>
                <dd>−{(quote.discount / 100).toFixed(0)} zł</dd>
              </div>
            )}
            {!!quote?.voucher?.amount && !quote.voucher.error && (
              <div className="sum-promo">
                <dt>{lang === "pl" ? "Voucher" : "Voucher"} {quote.voucher.code}</dt>
                <dd>−{(quote.voucher.amount / 100).toFixed(quote.voucher.amount % 100 ? 2 : 0)} zł</dd>
              </div>
            )}
          </dl>
          <div className="sum-code">
            <label htmlFor="bk-code">{t.code}</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input id="bk-code" className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (form.code) refreshQuote(); } }} />
              <button type="button" className="btn-ghost" style={{ height: 52 }} onClick={() => refreshQuote()} disabled={!sims.length || !form.code}>
                {t.apply}
              </button>
            </div>
            {form.code && quote?.voucher ? (
              quote.voucher.error ? (
                <span className="err">
                  {quote.voucher.error === "used"
                    ? lang === "pl" ? "Ten voucher jest już wykorzystany." : "This voucher has already been used."
                    : quote.voucher.error === "expired"
                      ? lang === "pl" ? "Ten voucher wygasł." : "This voucher has expired."
                      : lang === "pl" ? "Voucher jest na inny symulator lub czas jazdy. Wybierz ten z vouchera." : "The voucher is for a different simulator or ride time."}
                </span>
              ) : (
                <span className="ok">{lang === "pl" ? "Voucher działa" : "Voucher applied"}</span>
              )
            ) : form.code && quote?.codeValid === true && (quote.codeApplied ? <span className="ok">{t.codeOk}</span> : <span className="hint" style={{ marginTop: 6 }}>{t.codeWeaker}</span>)}
            {form.code && !quote?.voucher && quote?.codeValid === false && <span className="err">{t.codeBad}</span>}
          </div>
          <div className="bk-total">
            <span>{t.total}</span>
            <b>{quote ? `${(quote.total / 100).toFixed(quote.total % 100 ? 2 : 0)} zł` : "—"}</b>
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          {wholeSalon ? (
            <div className="whole" role="status">
              <p>{t.wholeSalon}</p>
              {SITE.groupPhones.map((p) => (
                <a key={p} className="btn-white" href={`tel:${p.replace(/\s/g, "")}`} style={{ width: "100%", minHeight: 54, height: "auto", padding: "10px 16px" }}>
                  {lang === "pl" ? "Zadzwoń" : "Call"}: {p}
                </a>
              ))}
            </div>
          ) : (
            <>
              <div className="pay-methods" role="radiogroup" aria-label={t.method}>
                {([["blik", "BLIK"], ["card", lang === "pl" ? "Karta" : "Card"], ["gpay", "Google Pay"], ...(applePay ? [["apay", "Apple Pay"]] : []), ["other", lang === "pl" ? "Przelew / inne" : "Bank transfer / other"]] as [typeof method, string][]).filter(([k]) => k === "other" || enabled.includes(k)).map(([k, label]) => (
                  <button type="button" role="radio" aria-checked={method === k} key={k} className={`opt ${method === k ? "on" : ""}`} onClick={() => setMethod(k)}>
                    {label}
                  </button>
                ))}
              </div>
            <button type="submit" className="btn-white" style={{ width: "100%", height: 58 }} disabled={!ready || busy || !signedIn}>
              {busy ? t.paying : t.pay}
            </button>
            </>
          )}
          <p className="hint" style={{ fontSize: 12.5 }}>{t.hold}</p>
          <p className="hint" style={{ fontSize: 12.5 }}>{t.methods}</p>
          <p className="hint" style={{ fontSize: 12.5 }}>
            {t.longer} <b>{SITE.groupPhones.join(lang === "pl" ? " lub " : " or ")}</b>
          </p>
        </div>
      </aside>
        </section>
        )}
      </div>

      <style jsx>{`
        .bk { display: block; }
        .bk-main { display: grid; gap: 48px; min-width: 0; grid-template-columns: minmax(0, 1fr); }
        .bk-step { min-width: 0; }
        .bk-final { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 360px); gap: clamp(24px, 4vw, 64px); align-items: start; scroll-margin-top: 110px; animation: bkIn .5s cubic-bezier(.2,.8,.2,1); }
        .bk-data { min-width: 0; }
        @keyframes bkIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        .sum-code { display: grid; gap: 8px; padding: 14px 0 4px; border-top: 1px solid var(--line); }
        .sum-code label { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
        .pay-methods { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .bk-step h2 { font-size: clamp(24px, 2.4vw, 34px); display: flex; gap: 16px; align-items: baseline; margin-bottom: 22px; }
        .bk-step h2 span { font-size: 12px; letter-spacing: .2em; color: var(--muted); }
        .chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .opt { height: 56px; padding: 0 22px; border-radius: 999px; border: 1px solid var(--line-2); background: transparent; cursor: pointer; font-size: 14px; color: #bbb; }
        .opt b { font-size: 20px; font-weight: 500; color: #fff; margin-right: 2px; }
        .opt.on { background: #fff; color: #000; border-color: #fff; }
        .opt.on b { color: #000; }
        .hint { color: var(--muted); font-size: 14px; margin-top: 14px; }
        .bk-fine { font-size: 11.5px; line-height: 1.5; color: rgba(255,255,255,.42); margin: -4px 0 12px; max-width: 80ch; }
        .bk-sub { margin: 26px 0 12px; font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
        .hint b { color: #ddd; font-weight: 500; }
        .days { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; scrollbar-width: thin; }
        .day { flex: 0 0 auto; width: 74px; height: 92px; border-radius: 16px; border: 1px solid var(--line-2); background: #090909; display: grid; place-items: center; align-content: center; gap: 2px; cursor: pointer; }
        .day b { font-size: 26px; font-weight: 500; line-height: 1.1; }
        .whole { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; gap: 10px; padding: 18px; border-radius: 16px; border: 1px solid rgba(255,42,42,.45); background: rgba(255,42,42,.08); }
        .whole p { margin: 0; color: #eee; line-height: 1.5; }
        .whole .btn-white { display: inline-flex; align-items: center; justify-content: center; white-space: normal; text-align: center; }
        .day small { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; }
        .day .day-hours { font-size: 9px; letter-spacing: 0; color: #ffcf6b; text-transform: none; white-space: nowrap; }
        .day.on { background: #fff; color: #000; border-color: #fff; }
        .day.on small { color: #555; }
        .day:disabled { opacity: .3; cursor: not-allowed; }
        .times { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; }
        .time { height: 52px; border-radius: 12px; border: 1px solid var(--line-2); background: #090909; cursor: pointer; font-size: 15px; font-variant-numeric: tabular-nums; display: grid; place-items: center; align-content: center; line-height: 1.1; }
        .time i { font-style: normal; font-size: 10.5px; color: var(--muted); }
        .time.on { background: #fff; color: #000; border-color: #fff; }
        .time.on i { color: #555; }
        .time.dim { opacity: .4; }
        .promo { margin-bottom: 18px; border: 1px solid var(--line); border-radius: 18px; padding: 18px; display: grid; gap: 14px; background: radial-gradient(120% 140% at 100% 0%, rgba(255,42,42,.18), transparent 60%), #070707; transition: border-color .3s; }
        .promo.on { border-color: rgba(26,255,90,.45); }
        .sum-promo { background: var(--red) !important; color: #fff; border-radius: 12px; padding: 12px 14px !important; margin: 6px -14px; box-shadow: 0 8px 30px rgba(255,42,42,.35); animation: sumglow 2.4s ease-in-out infinite; }
        .sum-promo dt, .sum-promo dd { color: #fff !important; font-weight: 700; }
        .sum-promo dd { font-size: 1.15em; }
        @keyframes sumglow { 0%, 100% { box-shadow: 0 8px 30px rgba(255,42,42,.3); } 50% { box-shadow: 0 8px 44px rgba(255,42,42,.65); } }
        .promo-open { padding: clamp(22px, 3vw, 34px); border-color: var(--red) !important; background: radial-gradient(120% 160% at 100% 0%, rgba(255,42,42,.32), transparent 60%), #0a0a0a; }
        .promo-open .promo-head { gap: 10px; }
        .promo-open .promo-head b { font-size: clamp(26px, 3.4vw, 46px); font-weight: 600; letter-spacing: -.03em; line-height: 1.05; }
        .promo-open .promo-head span { font-size: clamp(15px, 1.3vw, 18px); color: rgba(255,255,255,.75); }
        .promo-head { display: grid; gap: 4px; }
        .promo-head b { font-size: 18px; font-weight: 500; }
        .promo-head span { color: var(--muted); font-size: 14px; }
        .promo-tiers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .promo-tiers li { border: 1px solid var(--line-2); border-radius: 16px; padding: 16px 18px; display: grid; gap: 4px; background: rgba(255,255,255,.03); transition: background .3s, color .3s, border-color .3s; }
        .promo-tiers b { font-size: 26px; font-weight: 600; letter-spacing: -.03em; line-height: 1; }
        .promo-tiers span { font-size: 13px; color: var(--muted); }
        .promo-tiers li.hit { background: #fff; color: #000; border-color: #fff; }
        .promo-tiers li.hit span { color: #555; }
        .promo-tiers li.big { grid-column: 1 / -1; gap: 10px; padding: 18px; border-color: rgba(225,29,42,.6); background: linear-gradient(135deg, rgba(225,29,42,.18), rgba(225,29,42,.04)); }
        .promo-tiers li.big b { font-size: 34px; }
        .promo-tiers li.big > span:not(.tier-tel) { font-size: 14px; color: #fff; }
        .tier-tel { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 8px; margin-top: 4px; }
        .tier-tel a { display: flex; align-items: center; justify-content: center; gap: 8px; height: 46px; border-radius: 999px; background: #e11d2a; color: #fff; font-size: 15px; font-weight: 600; text-decoration: none; letter-spacing: .01em; }
        .tier-tel a svg { width: 16px; height: 16px; flex: none; }
        .promo-tiers li.big.hit { background: #fff; } .promo-tiers li.big.hit > span:not(.tier-tel) { color: #000; }
        .promo-state { font-size: 13.5px; color: #9ff0c0; min-height: 1.2em; margin: 0; }
        .promo-actions { display: flex; gap: 8px; flex-wrap: wrap; }
        .promo-actions :global(.btn-ghost) { height: 44px; }
        .bk-side { position: sticky; top: 100px; min-width: 0; }
        .bk-sum { padding: 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0; }
        dl { margin: 0; display: grid; }
        dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
        dt { color: var(--muted); flex: none; }
        dd { margin: 0; text-align: right; min-width: 0; overflow-wrap: anywhere; }
        .bk-total { display: flex; justify-content: space-between; align-items: baseline; padding-top: 4px; }
        .bk-total b { font-size: 34px; font-weight: 500; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
        @media (max-width: 980px) { .bk-final { grid-template-columns: minmax(0, 1fr); } .bk-side { position: static; } }
      `}</style>
    </form>
  );
}
