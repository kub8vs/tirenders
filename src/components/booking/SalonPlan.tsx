"use client";

import { SIMULATORS, zl, type SimDef } from "@/config/site";

type Props = {
  free: string[] | null; // null = nie wybrano godziny
  selected: string[];
  onSelect: (id: string) => void;
  price: (s: SimDef) => number | null;
  lang: "pl" | "en";
};

// Plan salonu z góry: wszystkie stanowiska w jednym rzędzie, od prawej Nissan, E46, M4, Formuła, potem platformy ruchu.
// Recepcja na dole. Karoserie rysujemy jako sylwetki aut, ringi jako kokpity.
const ORDER = ["dof5-a", "dof5-b", "dof6", "gt3", "bmw-m4", "bmw-e46", "nissan-370z"];
const W = 210;
const H = 72;
const pos = (id: string) => {
  const i = ORDER.indexOf(id);
  return { x: 21 + (i < 0 ? 0 : i) * 28, y: 27 };
};

export default function SalonPlan({ free, selected, onSelect, price, lang }: Props) {
  const list = [...SIMULATORS].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  return (
    <div className="plan">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={lang === "pl" ? "Plan salonu" : "Venue map"}>
        <defs>
          <pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M4 0H0V4" fill="none" stroke="rgba(255,255,255,.04)" strokeWidth=".2" />
          </pattern>
          <radialGradient id="pool" cx="50%" cy="40%" r="70%">
            <stop offset="0" stopColor="rgba(255,255,255,.07)" />
            <stop offset="1" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>
        <rect x="1" y="1" width={W - 2} height={H - 2} rx="3" fill="#060606" stroke="rgba(255,255,255,.12)" strokeWidth=".3" />
        <rect x="1" y="1" width={W - 2} height={H - 2} rx="3" fill="url(#grid)" />
        <rect x="1" y="1" width={W - 2} height={H - 2} rx="3" fill="url(#pool)" />
        <rect x={W / 2 - 22} y={H - 11} width="44" height="6" rx="1.2" fill="#141414" stroke="rgba(255,255,255,.3)" strokeWidth=".3" />
        <text x={W / 2} y={H - 7.1} textAnchor="middle" fontSize="2.3" fill="rgba(255,255,255,.55)" letterSpacing=".6">
          {lang === "pl" ? "RECEPCJA" : "RECEPTION"}
        </text>
        {list.map((s) => {
          const soon = s.status !== "ACTIVE";
          const isFree = !soon && (free === null || free.includes(s.id));
          const isSel = selected.includes(s.id);
          const body = s.priceGroup === "STANDARD" || s.priceGroup === "PREMIUM";
          const p = price(s);
          return (
            <g
              key={s.id}
              transform={`translate(${pos(s.id).x} ${pos(s.id).y})`}
              className={`rig-node ${isFree ? "free" : "busy"} ${isSel ? "sel" : ""}`}
              role="button"
              tabIndex={isFree ? 0 : -1}
              aria-pressed={isSel}
              aria-disabled={!isFree}
              aria-label={`${s.name}${soon ? (lang === "pl" ? ", wkrótce" : ", coming soon") : isFree ? "" : lang === "pl" ? ", zajęte" : ", taken"}`}
              onClick={() => isFree && onSelect(s.id)}
              onKeyDown={(e) => {
                if (isFree && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelect(s.id);
                }
              }}
            >
              <rect x="-10" y="-13" width="20" height="26" rx="2" className="hit" />
              {body ? (
                <path d="M-4.6 -9.8c0-1.6 1.4-2.6 4.6-2.6s4.6 1 4.6 2.6l.4 6.8v10.4c0 1.8-1.4 2.8-5 2.8s-5-1-5-2.8V-3z M-3.4 -4.6h6.8l-.6 3.8h-5.6z M-3.4 4.4h6.8l-.4 2.6h-6z" className="shape" />
              ) : (
                <g className="shape">
                  <rect x="-4" y="-9" width="8" height="18" rx="1.6" />
                  <circle cx="0" cy="-5.8" r="2.4" className="wheel" />
                  <rect x="-2.6" y="0" width="5.2" height="6.6" rx="1.4" className="seat" />
                </g>
              )}
              {s.dof && (
                <circle cx="0" cy="0" r="7.6" className="dofring" strokeDasharray={s.dof === 6 ? "1.2 .8" : "2 1.4"} />
              )}
              <g>
                <text y="16.4" textAnchor="middle" className="lbl">
                  {s.name}
                </text>
                <text y="19.4" textAnchor="middle" className="typ">
                  {s.dof ? `${s.dof}DOF` : s.priceGroup === "GT3" ? "F1" : lang === "pl" ? "KAROSERIA" : "CAR BODY"} · {s.modes.map((m) => m.toUpperCase()).join(" / ")}
                </text>
                <text y="23.2" textAnchor="middle" className="sub">
                  {soon ? (lang === "pl" ? "wkrótce" : "soon") : isFree ? (p ? `${zl(p)} zł` : "") : lang === "pl" ? "zajęte" : "taken"}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      <style jsx>{`
        .plan { border-radius: 18px; overflow-x: auto; border: 1px solid var(--line); background: #030303; }
        svg { display: block; width: 100%; min-width: 640px; height: auto; font-family: var(--font); }
        :global(.rig-node) { cursor: pointer; outline: none; }
        :global(.rig-node .hit) { fill: transparent; }
        :global(.rig-node .shape), :global(.rig-node .shape rect) { fill: #1c1c1c; stroke: rgba(255,255,255,.35); stroke-width: .3; transition: fill .25s, stroke .25s; }
        :global(.rig-node .wheel) { fill: none; stroke: rgba(255,255,255,.5); stroke-width: .35; }
        :global(.rig-node .shape .seat) { fill: #2a2a2a; }
        :global(.rig-node .dofring) { fill: none; stroke: rgba(255,255,255,.18); stroke-width: .25; }
        :global(.rig-node .lbl) { font-size: 2.3px; fill: #e5e5e5; }
        :global(.rig-node .sub) { font-size: 2.5px; font-weight: 600; fill: #fff; }
        :global(.rig-node .typ) { font-size: 1.55px; letter-spacing: .12px; fill: #ff6a6a; }
        :global(.rig-node.free:hover .shape), :global(.rig-node.free:focus-visible .shape), :global(.rig-node.free:hover .shape rect) { stroke: #fff; fill: #2b2b2b; }
        :global(.rig-node.busy) { cursor: not-allowed; opacity: .32; }
        :global(.rig-node.sel .shape), :global(.rig-node.sel .shape rect) { fill: #fff; stroke: #fff; }
        :global(.rig-node.sel .shape .seat) { fill: #bbb; }
        :global(.rig-node.sel .wheel) { stroke: #000; }
        :global(.rig-node.sel .dofring) { stroke: #fff; }
        :global(.rig-node.sel .sub) { fill: #fff; }
        :global(.rig-node:focus-visible .hit) { stroke: #fff; stroke-width: .3; }
      `}</style>
    </div>
  );
}
