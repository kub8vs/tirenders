"use client";
import Arrow from "@/components/Arrow";

import { useCallback, useEffect, useState } from "react";
import { SESJA, sesjaSrc } from "@/content/gallery";

// Wszystkie zdjęcia z sesji w kolumnach. Kliknięcie otwiera podgląd na cały ekran (strzałki, Esc, przesunięcie palcem).
export default function Masonry({ lang }: { lang: "pl" | "en" }) {
  const pl = lang === "pl";
  const [open, setOpen] = useState<number | null>(null);
  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + SESJA.length) % SESJA.length)), []);
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
    };
  }, [open, step]);
  const [x0, setX0] = useState<number | null>(null);
  return (
    <>
      <div className="ms">
        {SESJA.map(([n, w, h], i) => (
          <button type="button" key={n} className="ms-item" onClick={() => setOpen(i)} aria-label={pl ? `Powiększ zdjęcie ${i + 1}` : `Enlarge photo ${i + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sesjaSrc(n)} width={w} height={h} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      {open !== null && (
        <div
          className="lb"
          role="dialog"
          aria-modal="true"
          aria-label={pl ? "Podgląd zdjęcia" : "Photo preview"}
          onClick={() => setOpen(null)}
          onTouchStart={(e) => setX0(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (x0 === null) return;
            const dx = e.changedTouches[0].clientX - x0;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            setX0(null);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sesjaSrc(SESJA[open][0])} alt="" onClick={(e) => e.stopPropagation()} />
          <button type="button" className="lb-x" onClick={() => setOpen(null)} aria-label={pl ? "Zamknij" : "Close"}>×</button>
          <button type="button" className="lb-p" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label={pl ? "Poprzednie" : "Previous"}><Arrow dir="left" /></button>
          <button type="button" className="lb-n" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label={pl ? "Następne" : "Next"}><Arrow /></button>
          <span className="lb-c">{open + 1} / {SESJA.length}</span>
        </div>
      )}
      <style jsx>{`
        .ms { columns: 3 300px; column-gap: 12px; }
        .ms-item { display: block; width: 100%; margin: 0 0 12px; padding: 0; border: 0; background: #0b0b0b; border-radius: 14px; overflow: hidden; cursor: zoom-in; break-inside: avoid; }
        .ms-item img { display: block; width: 100%; height: auto; transition: transform .6s cubic-bezier(.16,1,.3,1), opacity .3s; }
        .ms-item:hover img { transform: scale(1.03); }
        .lb { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,.94); display: grid; place-items: center; animation: lbIn .25s ease; }
        @keyframes lbIn { from { opacity: 0; } }
        .lb img { max-width: 92vw; max-height: 86svh; border-radius: 10px; }
        .lb button { position: absolute; width: 52px; height: 52px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.4); color: #fff; font-size: 20px; cursor: pointer; }
        .lb-x { top: 20px; right: 20px; font-size: 26px !important; }
        .lb-p { left: 20px; top: 50%; transform: translateY(-50%); }
        .lb-n { right: 20px; top: 50%; transform: translateY(-50%); }
        .lb-c { position: absolute; bottom: 22px; left: 50%; transform: translateX(-50%); font-size: 12px; letter-spacing: .2em; color: rgba(255,255,255,.6); }
        @media (max-width: 700px) { .lb-p, .lb-n { top: auto; bottom: 12px; transform: none; } }
      `}</style>
    </>
  );
}
