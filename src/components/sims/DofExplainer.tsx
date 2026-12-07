"use client";

import { useEffect, useState } from "react";

// Sześć stopni swobody na żywo: wybierasz ruch, kokpit go pokazuje. Bez kliknięcia przełącza się sam.
const AXES = [
  { id: "surge", name: "Przód / tył", when: "Hamowanie i gaz", k: "surge" },
  { id: "sway", name: "Na boki", when: "Szybki zakręt", k: "sway" },
  { id: "heave", name: "Góra / dół", when: "Tarki i dobicie zawieszenia", k: "heave" },
  { id: "roll", name: "Przechył", when: "Przenoszenie ciężaru w łuku", k: "roll" },
  { id: "pitch", name: "Pochylenie", when: "Nurkowanie przy hamowaniu", k: "pitch" },
  { id: "yaw", name: "Obrót", when: "Zmiana kierunku w drifcie", k: "yaw" },
];

export default function DofExplainer() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((x) => (x + 1) % AXES.length), 2600);
    return () => clearInterval(t);
  }, [auto]);
  const a = AXES[i];
  return (
    <div className="dof">
      <div className="dof-stage" aria-hidden="true">
        <div className={`dof-rig m-${a.k}`} key={a.id}>
          <svg viewBox="0 0 120 120">
            <rect x="30" y="14" width="60" height="92" rx="14" className="frame" />
            <circle cx="60" cy="38" r="15" className="wheel" />
            <rect x="57" y="23" width="6" height="8" rx="2" className="spoke" />
            <rect x="42" y="60" width="36" height="38" rx="10" className="seat" />
            <rect x="48" y="66" width="24" height="10" rx="4" className="seat2" />
          </svg>
        </div>
        <div className="dof-floor" />
        <span className="dof-tag">{i + 1} / 6</span>
      </div>
      <ol className="dof-list">
        {AXES.map((x, n) => (
          <li key={x.id}>
            <button type="button" className={n === i ? "on" : ""} onMouseEnter={() => { setAuto(false); setI(n); }} onClick={() => { setAuto(false); setI(n); }}>
              <span>{String(n + 1).padStart(2, "0")}</span>
              <b>{x.name}</b>
              <small>{x.when}</small>
            </button>
          </li>
        ))}
      </ol>
      <style jsx>{`
        .dof { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: clamp(20px, 4vw, 60px); align-items: center; }
        .dof-stage { position: relative; aspect-ratio: 1; max-width: 420px; width: 100%; justify-self: center; perspective: 700px; display: grid; place-items: center; }
        .dof-floor { position: absolute; left: 12%; right: 12%; bottom: 8%; height: 18%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,42,42,.35), transparent); filter: blur(6px); }
        .dof-rig { width: 64%; transform-style: preserve-3d; animation-duration: 1.3s; animation-iteration-count: infinite; animation-timing-function: cubic-bezier(.45,0,.55,1); animation-direction: alternate; }
        .dof-rig svg { width: 100%; height: auto; display: block; filter: drop-shadow(0 20px 30px rgba(0,0,0,.6)); }
        .frame { fill: #151515; stroke: rgba(255,255,255,.55); stroke-width: 1.2; }
        .wheel { fill: none; stroke: #fff; stroke-width: 3; }
        .spoke { fill: #ff2a2a; }
        .seat { fill: #262626; stroke: rgba(255,255,255,.35); stroke-width: 1; }
        .seat2 { fill: #ff2a2a; opacity: .8; }
        .m-surge { animation-name: surge; } .m-sway { animation-name: sway; } .m-heave { animation-name: heave; }
        .m-roll { animation-name: roll; } .m-pitch { animation-name: pitch; } .m-yaw { animation-name: yaw; }
        @keyframes surge { from { transform: translateY(-9%); } to { transform: translateY(9%); } }
        @keyframes sway { from { transform: translateX(-11%); } to { transform: translateX(11%); } }
        @keyframes heave { from { transform: scale(.9); } to { transform: scale(1.06); } }
        @keyframes roll { from { transform: rotateY(-24deg); } to { transform: rotateY(24deg); } }
        @keyframes pitch { from { transform: rotateX(-26deg); } to { transform: rotateX(22deg); } }
        @keyframes yaw { from { transform: rotate(-14deg); } to { transform: rotate(14deg); } }
        .dof-tag { position: absolute; top: 6px; left: 6px; font-size: 11px; letter-spacing: .18em; color: var(--muted); }
        .dof-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
        .dof-list li { border-bottom: 1px solid var(--line); }
        .dof-list button { width: 100%; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: baseline; padding: 16px 4px; background: none; border: 0; color: inherit; text-align: left; cursor: pointer; transition: color .3s, padding .3s; }
        .dof-list span { font-size: 12px; letter-spacing: .14em; color: var(--muted); }
        .dof-list b { font-size: clamp(18px, 1.8vw, 24px); font-weight: 500; letter-spacing: -.02em; color: #8d8d8d; transition: color .3s; }
        .dof-list small { font-size: 13px; color: var(--muted); }
        .dof-list button.on { padding-left: 14px; }
        .dof-list button.on b { color: #fff; }
        .dof-list button.on span { color: #ff2a2a; }
        @media (max-width: 820px) { .dof { grid-template-columns: minmax(0, 1fr); } .dof-stage { max-width: 280px; } .dof-list small { display: none; } }
        @media (prefers-reduced-motion: reduce) { .dof-rig { animation: none; } }
      `}</style>
    </div>
  );
}
