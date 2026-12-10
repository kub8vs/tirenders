"use client";

import { useEffect, useRef } from "react";
import Cta from "@/components/Cta";
import Rich from "@/components/Rich";
import { BOOKING, GLOVES_PRICE, SITE } from "@/config/site";

const F = BOOKING.freeCancelHours;

const T = {
  pl: {
    payTitle: "Płacisz tylko za jazdę",
    payLead: "Stoper rusza dopiero, gdy wyjeżdżasz z boksu. *Wszystko przed startem jest gratis.*",
    free: [
      ["Ustawienie fotela i pedałów", "0 zł"],
      ["Briefing: gdzie hamować", "0 zł"],
      ["Rękawiczki", `${GLOVES_PRICE} zł, już w cenie`],
    ],
    cancelTitle: "Odwołanie i zmiana terminu",
    cancelLead: "Jak światła na starcie: zielone, żółte, czerwone.",
    zones: [
      ["green", `Co najmniej ${F} h przed`, "Odwołujesz w koncie. Oddajemy 100%."],
      ["amber", `Mniej niż ${F} h przed`, "Nie odwołasz, ale przełożysz termin bez dopłat, aż do startu."],
      ["red", "Spóźnienie", "Do 10 min czekamy, ale jazda kończy się o czasie. Później możemy nie zacząć."],
    ],
    marks: ["Rezerwacja", `−${F} h`, "Start", "+10 min"],
    driversTitle: "Ile osób na jednym stanowisku?",
    drivers: [
      ["15–30 min", "1 kierowca", "Przy rezerwacji na 30 minut i krócej na symulatorze jeździ jedna osoba."],
      ["60 min i więcej", "Zmiana co 30 min", "Przy rezerwacji na godzinę i dłużej możecie zmieniać kierowcę co 30 minut."],
    ],
    methodsTitle: "Płacisz od razu, online",
    hold: "Tyle trzymamy Twój termin, zanim wróci do puli",
    min: "min",
    groupTitle: "Dłużej niż 120 minut albo cały salon?",
    groupLead: "Urodziny, firma, liga znajomych. *Cały salon dla Was.* Ustalamy telefonicznie.",
    groupCta: "Zadzwoń",
    soon: "Numer telefonu wkrótce",
  },
  en: {
    payTitle: "You only pay for driving",
    payLead: "The stopwatch only starts when you leave the pits. *Everything before the start is free.*",
    free: [
      ["Seat and pedal setup", "0 zł"],
      ["Briefing: where to brake", "0 zł"],
      ["Gloves", `${GLOVES_PRICE} zł, already included`],
    ],
    cancelTitle: "Cancelling and rescheduling",
    cancelLead: "Like the start lights: green, amber, red.",
    zones: [
      ["green", `At least ${F} h before`, "Cancel in your account. 100% back."],
      ["amber", `Less than ${F} h before`, "No cancelling, but you can reschedule at no cost until the start."],
      ["red", "Running late", "We wait up to 10 min, but the session still ends on time. Later we may not start."],
    ],
    marks: ["Booking", `−${F} h`, "Start", "+10 min"],
    driversTitle: "How many people per rig?",
    drivers: [
      ["15–30 min", "1 driver", "For bookings of 30 minutes or less, one person drives the rig."],
      ["60 min or more", "Swap every 30 min", "For bookings of an hour or more, you can swap drivers every 30 minutes."],
    ],
    methodsTitle: "Pay right away, online",
    hold: "How long we hold your slot before it goes back to the pool",
    min: "min",
    groupTitle: "Longer than 120 minutes or the whole venue?",
    groupLead: "Birthdays, company events, a league with friends. *The whole venue is yours.* Arranged by phone.",
    groupCta: "Call us",
    soon: "Phone number coming soon",
  },
};

const METHODS = ["BLIK", "Karta / Card", "Apple Pay", "Google Pay"];

export default function PricingInfo({ lang }: { lang: "pl" | "en" }) {
  const t = T[lang];
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = root.current!.querySelectorAll<HTMLElement>(".pi-anim");
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.35 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <div className="pi" ref={root}>
      {/* stoper */}
      <section className="pi-card pi-watch pi-anim">
        <div className="watch" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="108" r="78" className="w-face" />
            <circle cx="100" cy="108" r="78" className="w-prog" />
            <rect x="90" y="12" width="20" height="14" rx="3" className="w-btn" />
            <line x1="100" y1="108" x2="100" y2="46" className="w-hand" />
            <circle cx="100" cy="108" r="5" fill="#fff" />
          </svg>
        </div>
        <div className="pi-text">
          <h2>{t.payTitle}</h2>
          <p>
            <Rich text={t.payLead} />
          </p>
          <ul className="free-list">
            {t.free.map(([a, b]) => (
              <li key={a}>
                <span>{a}</span>
                <b>{b}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ilu kierowców */}
      <section className="pi-card pi-anim">
        <div className="pi-text">
          <h2>{t.driversTitle}</h2>
        </div>
        <div className="drivers">
          {t.drivers.map(([a, b, c]) => (
            <div key={a} className="drv">
              <small>{a}</small>
              <b>{b}</b>
              <span>{c}</span>
            </div>
          ))}
        </div>
      </section>

      {/* płatności + hold */}
      <div className="pi-row">
        <section className="pi-card pi-anim">
          <div className="pi-text">
            <h2>{t.methodsTitle}</h2>
          </div>
          <ul className="methods">
            {METHODS.map((m, i) => (
              <li key={m} style={{ transitionDelay: `${i * 80}ms` }}>
                {m}
              </li>
            ))}
          </ul>
        </section>
        <section className="pi-card pi-hold pi-anim">
          <div className="hold-ring" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" className="h-bg" />
              <circle cx="60" cy="60" r="52" className="h-fg" />
            </svg>
            <b>
              {BOOKING.holdMin}
              <small>{t.min}</small>
            </b>
          </div>
          <p>{t.hold}</p>
        </section>
      </div>

      {/* grupy */}
      <section className="pi-card pi-group pi-anim">
        <div className="pi-text">
          <h2>{t.groupTitle}</h2>
          <p>
            <Rich text={t.groupLead} />
          </p>
        </div>
        <div className="group-cta">
          {SITE.groupPhones.map((p) => (
            <a key={p} href={`tel:${p.replace(/\s/g, "")}`} style={{ display: "block", fontWeight: 600, fontSize: "inherit", color: "inherit" }}><b>{p}</b></a>
          ))}
          <Cta external href={`tel:${SITE.groupPhones[0].replace(/\s/g, "")}`}>
            {t.groupCta}
          </Cta>
        </div>
      </section>

      {/* oś czasu odwołań */}
      <section className="pi-fine">
        <b>{t.cancelTitle}</b>
        {t.zones.map(([c, a, b]) => (
          <span key={c}>
            {a}: {b}
          </span>
        ))}
        <span className="pi-break">{lang === "pl" ? "Między rezerwacjami robimy przerwę na przygotowanie stanowiska: po jeździe 15 min to 5 min, po 30 i 60 min to 10 min, po 90 i 120 min to 15 min." : "Between bookings we take a short break to reset the rig: 5 min after a 15-min ride, 10 min after 30 or 60 min, 15 min after 90 or 120 min."}</span>
      </section>

      <style jsx>{`
        .pi { display: grid; gap: 12px; }
        .pi-card { border: 1px solid var(--line); border-radius: 22px; background: #070707; padding: clamp(22px, 3vw, 40px); position: relative; overflow: hidden; }
        .pi-text { max-width: 52ch; display: grid; gap: 10px; }
        .pi-text h2 { font-size: clamp(28px, 3.2vw, 46px); }
        .pi-text p { color: var(--muted); }
        .pi-row { display: grid; grid-template-columns: 1.6fr 1fr; gap: 12px; }
        @media (max-width: 860px) { .pi-row { grid-template-columns: minmax(0, 1fr); } }

        .pi-watch { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: clamp(20px, 4vw, 60px); align-items: center; }
        @media (max-width: 700px) { .pi-watch { grid-template-columns: minmax(0, 1fr); } .watch { max-width: 180px; } }
        .watch svg { width: 100%; height: auto; }
        .w-face { fill: none; stroke: rgba(255,255,255,.1); stroke-width: 10; }
        .w-prog { fill: none; stroke: var(--red); stroke-width: 10; stroke-linecap: round; stroke-dasharray: 490; stroke-dashoffset: 490; transform: rotate(-90deg); transform-origin: 100px 108px; transition: stroke-dashoffset 2.6s cubic-bezier(.6,0,.2,1); }
        .w-btn { fill: #333; }
        .w-hand { stroke: #fff; stroke-width: 3; stroke-linecap: round; transform-origin: 100px 108px; }
        .in .w-prog { stroke-dashoffset: 120; }
        .in .w-hand { animation: hand 2.6s cubic-bezier(.6,0,.2,1) forwards; }
        @keyframes hand { to { transform: rotate(272deg); } }
        .free-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; }
        .free-list li { display: flex; justify-content: space-between; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); opacity: 0; transform: translateX(-16px); transition: opacity .6s, transform .6s cubic-bezier(.16,1,.3,1); }
        .in .free-list li { opacity: 1; transform: none; }
        .in .free-list li:nth-child(2) { transition-delay: .15s; }
        .in .free-list li:nth-child(3) { transition-delay: .3s; }
        .free-list b { color: #9ff0c0; font-weight: 500; }

        .pi-fine { display: grid; gap: 2px; margin-top: 18px; padding: 0 4px; font-size: 11.5px; line-height: 1.5; color: rgba(255,255,255,.38); max-width: 80ch; }
        .pi-break { margin-top: 8px; }
        .pi-fine b { font-weight: 500; color: rgba(255,255,255,.5); }
        .pi-cancel { padding: clamp(18px, 2.2vw, 26px); }
        .pi-cancel .pi-text h2 { font-size: clamp(20px, 2vw, 26px); }
        .pi-cancel .pi-text p { font-size: 14px; }
        .pi-cancel .tl { margin-top: 20px; }
        .pi-cancel .tl-zones { gap: 8px; margin-top: 16px; }
        .pi-cancel .tl-zone { padding: 12px 14px; border-radius: 12px; }
        .pi-cancel .tl-zone b { font-size: 14px; }
        .pi-cancel .tl-zone span { font-size: 13px; }
        .tl { margin-top: 36px; }
        .tl-bar { display: grid; grid-template-columns: 3fr 2fr 1fr; gap: 4px; height: 10px; }
        .tl-seg { border-radius: 6px; transform: scaleX(0); transform-origin: left; transition: transform .9s cubic-bezier(.6,0,.2,1); }
        .tl-seg.green { background: #1aff5a; box-shadow: 0 0 18px rgba(26,255,90,.5); }
        .tl-seg.amber { background: #ffc400; box-shadow: 0 0 18px rgba(255,196,0,.5); transition-delay: .5s; }
        .tl-seg.red { background: var(--red); box-shadow: 0 0 18px rgba(255,42,42,.5); transition-delay: 1s; }
        .in .tl-seg { transform: none; }
        .tl-marks { display: grid; grid-template-columns: 3fr 2fr 1fr 0fr; margin-top: 10px; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
        .tl-marks span:last-child { text-align: right; white-space: nowrap; transform: translateX(-100%); color: #fff; }
        .tl-zones { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 28px; }
        @media (max-width: 760px) { .tl-zones { grid-template-columns: minmax(0, 1fr); } }
        .tl-zone { border-radius: 16px; padding: 18px; border: 1px solid var(--line); display: grid; gap: 8px; opacity: 0; transform: translateY(14px); transition: opacity .6s, transform .6s; }
        .in .tl-zone { opacity: 1; transform: none; }
        .in .tl-zone.amber { transition-delay: .5s; }
        .in .tl-zone.red { transition-delay: 1s; }
        .tl-zone b { font-weight: 500; font-size: 17px; }
        .tl-zone span { color: var(--muted); font-size: 14px; }
        .lamp { width: 16px; height: 16px; border-radius: 50%; }
        .green .lamp { background: #1aff5a; box-shadow: 0 0 14px #1aff5a; }
        .amber .lamp { background: #ffc400; box-shadow: 0 0 14px #ffc400; }
        .red .lamp { background: var(--red); box-shadow: 0 0 14px var(--red); }

        .drivers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 22px; border-top: 1px solid var(--line); }
        @media (max-width: 700px) { .drivers { grid-template-columns: minmax(0, 1fr); } }
        .drv { display: grid; gap: 6px; padding: 20px 24px 4px 0; opacity: 0; transform: translateY(12px); transition: opacity .6s, transform .6s cubic-bezier(.16,1,.3,1); }
        .drv + .drv { border-left: 1px solid var(--line); padding-left: 24px; }
        @media (max-width: 700px) { .drv + .drv { border-left: 0; border-top: 1px solid var(--line); padding-left: 0; } }
        .in .drv { opacity: 1; transform: none; }
        .in .drv + .drv { transition-delay: .2s; }
        .drv small { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--red); }
        .drv b { font-size: clamp(24px, 2.6vw, 36px); font-weight: 500; letter-spacing: -.02em; }
        .drv span { color: var(--muted); font-size: 15px; max-width: 40ch; }
        .methods { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
        .methods li { padding: 14px 20px; border-radius: 14px; background: #fff; color: #000; font-weight: 600; font-size: 15px; opacity: 0; transform: translateY(16px) rotate(-3deg); transition: opacity .5s, transform .6s cubic-bezier(.16,1,.3,1); }
        .in .methods li { opacity: 1; transform: none; }
        .pi-hold { display: grid; justify-items: center; text-align: center; gap: 14px; align-content: center; }
        .pi-hold p { color: var(--muted); max-width: 28ch; }
        .hold-ring { position: relative; width: 150px; }
        .hold-ring svg { width: 100%; transform: rotate(-90deg); }
        .h-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 8; }
        .h-fg { fill: none; stroke: #ffc400; stroke-width: 8; stroke-linecap: round; stroke-dasharray: 327; stroke-dashoffset: 0; }
        .in .h-fg { animation: drain 10s linear infinite; }
        @keyframes drain { to { stroke-dashoffset: 327; } }
        .hold-ring b { position: absolute; inset: 0; display: grid; place-content: center; font-size: 46px; font-weight: 400; letter-spacing: -.04em; line-height: 1; }
        .hold-ring small { font-size: 12px; color: var(--muted); letter-spacing: .14em; text-transform: uppercase; }

        .pi-group { background: radial-gradient(120% 140% at 100% 0%, rgba(255,42,42,.35), transparent 55%), #070707; display: flex; justify-content: space-between; align-items: end; gap: 24px; flex-wrap: wrap; }
        .group-cta { display: grid; gap: 12px; justify-items: end; }
        .group-cta b { font-size: clamp(22px, 2.4vw, 34px); font-weight: 500; }
        @media (prefers-reduced-motion: reduce) { .pi * { transition: none !important; animation: none !important; } }
      `}</style>
    </div>
  );
}
