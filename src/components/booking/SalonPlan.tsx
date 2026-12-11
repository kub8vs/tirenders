"use client";

import { SIMULATORS, zl, type SimDef } from "@/config/site";

type Props = {
  free: string[] | null; // null = nie wybrano godziny
  selected: string[];
  onSelect: (id: string) => void;
  price: (s: SimDef) => number | null;
  // rabat w % dla danego stanowiska (promocja albo rabat grupowy, gdyby je dobrać); 0 = brak
  disc?: (s: SimDef) => number;
  lang: "pl" | "en";
};

// Wybór stanowiska: kwadratowe kafelki z wyciętymi stanowiskami ze zdjęć z sesji (9.12.2026, tło usunięte), w kolejności jak w salonie
// (od prawej Nissan, E46, M4, Formuła, potem platformy ruchu). Recepcja pod spodem.
const ORDER = ["dof5-a", "dof5-b", "dof6", "gt3", "bmw-m4", "bmw-e46", "nissan-370z"];
const IMG: Record<string, string> = {
  "dof5-a": "foto-dof5-a",
  "dof5-b": "foto-dof5-b",
  dof6: "foto-dof6",
  gt3: "foto-f1",
  "bmw-m4": "foto-m4",
  "bmw-e46": "foto-e46",
  "nissan-370z": "foto-370z",
};

export default function SalonPlan({ free, selected, onSelect, price, disc, lang }: Props) {
  const pl = lang === "pl";
  const list = [...SIMULATORS].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  return (
    <div className="plan" role="group" aria-label={pl ? "Wybór stanowiska" : "Choose a rig"}>
      <div className="tiles">
        {list.map((s) => {
          const soon = s.status !== "ACTIVE";
          const isFree = !soon && (free === null || free.includes(s.id));
          const isSel = selected.includes(s.id);
          const p = price(s);
          const d = p ? disc?.(s) ?? 0 : 0;
          const np = p && d ? Math.round((p * (100 - d)) / 100) : p;
          const typ = s.dof ? `${s.dof}DOF` : s.priceGroup === "GT3" ? "F1" : pl ? "KAROSERIA" : "CAR BODY";
          return (
            <button
              key={s.id}
              type="button"
              className={`tile ${isFree ? "free" : "busy"} ${isSel ? "sel" : ""}`}
              disabled={!isFree}
              aria-pressed={isSel}
              aria-label={`${s.name}${soon ? (pl ? ", wkrótce" : ", coming soon") : isFree ? "" : pl ? ", zajęte" : ", taken"}`}
              onClick={() => onSelect(s.id)}
            >
              <span className="pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/img/rigs/${IMG[s.id] ?? "foto-f1"}.webp`} alt="" loading="lazy" decoding="async" />
                <i className="check" aria-hidden="true">✓</i>
              </span>
              <span className="nm">{s.name}</span>
              <span className="typ">
                {typ} · {s.modes.map((m) => m.toUpperCase()).join(" / ")}
              </span>
              <span className="pr">
                {soon ? (pl ? "wkrótce" : "soon") : !isFree ? (pl ? "zajęte" : "taken") : !p ? "" : d ? (
                  <>
                    <s>{zl(p)} zł</s> <b>{zl(np as number)} zł</b> <em>−{d}%</em>
                  </>
                ) : `${zl(p)} zł`}
              </span>
            </button>
          );
        })}
      </div>
      <div className="desk">{pl ? "RECEPCJA" : "RECEPTION"}</div>
      <style jsx>{`
        .plan { border-radius: 18px; border: 1px solid var(--line); background: #030303; padding: 14px; }
        .tiles { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; }
        .tile {
          display: flex; flex-direction: column; align-items: stretch; gap: 3px; padding: 0 0 10px; text-align: center;
          background: #0b0b0b; border: 1px solid rgba(255,255,255,.1); border-radius: 14px; color: #e5e5e5;
          font: inherit; cursor: pointer; transition: border-color .2s, background .2s, transform .2s;
        }
        .pic { position: relative; display: block; aspect-ratio: 1 / 1; border-radius: 13px 13px 0 0; overflow: hidden;
          background:
            radial-gradient(55% 16% at 50% 84%, rgba(255,42,42,.32), transparent 70%),
            radial-gradient(70% 60% at 50% 45%, #232323, #0b0b0b 75%);
        }
        .pic::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 34%;
          background: repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 22px), linear-gradient(transparent, rgba(255,42,42,.06));
          transform: perspective(160px) rotateX(55deg); transform-origin: bottom; }
        .pic img { position: relative; width: 100%; height: 100%; object-fit: contain; display: block; padding: 4%;
          filter: drop-shadow(0 10px 14px rgba(0,0,0,.7)) drop-shadow(0 0 18px rgba(255,42,42,.12)); transition: transform .35s cubic-bezier(.16,1,.3,1); }
        .tile.sel .pic { background:
            radial-gradient(55% 18% at 50% 84%, rgba(255,42,42,.55), transparent 70%),
            radial-gradient(70% 60% at 50% 45%, #2a2a2a, #0b0b0b 75%); }
        .check { position: absolute; z-index: 2; top: 8px; right: 8px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
          font-style: normal; font-size: 12px; font-weight: 700; background: #fff; color: #000; opacity: 0; transform: scale(.6); transition: .2s; }
        .nm { font-size: 13px; font-weight: 600; padding: 4px 6px 0; line-height: 1.2; }
        .typ { font-size: 9.5px; letter-spacing: .08em; color: #ff6a6a; padding: 0 4px; }
        .pr { font-size: 13px; font-weight: 600; color: #fff; display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 2px 6px; padding: 0 4px; }
        .pr s { color: #c4c4c4; font-weight: 600; font-size: 13px; text-decoration-color: #ff2a2a; text-decoration-thickness: 2px; }
        .pr b { color: #fff; font-weight: 700; }
        .pr em { font-style: normal; font-size: 10px; font-weight: 700; color: #fff; background: #e10600; border-radius: 4px; padding: 1px 4px; letter-spacing: .02em; }
        .tile.free:hover, .tile.free:focus-visible { border-color: rgba(255,255,255,.5); background: #121212; outline: none; }
        .tile.free:hover img { transform: scale(1.06) translateY(-2%); }
        .tile.sel { border-color: #fff; background: #161616; box-shadow: 0 0 0 1px #fff inset; }
        .tile.sel .check { opacity: 1; transform: none; }
        .tile.busy { cursor: not-allowed; opacity: .35; }
        .tile.busy .pr { color: #aaa; font-weight: 500; }
        .desk { margin: 14px auto 0; width: min(260px, 60%); text-align: center; font-size: 10px; letter-spacing: .3em;
          color: rgba(255,255,255,.55); border: 1px solid rgba(255,255,255,.25); border-radius: 8px; padding: 7px 0; background: #111; }
        @media (max-width: 1000px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        @media (max-width: 640px) { .plan { padding: 10px; } .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } }
      `}</style>
    </div>
  );
}
