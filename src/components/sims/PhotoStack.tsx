"use client";
import { useRef, useState } from "react";
import Arrow from "@/components/Arrow";

// Stos zdjęć jednego stanowiska: górne zdjęcie na wierzchu, kolejne wystają spod spodu.
// Klik w zdjęcie lub strzałkę przekłada górne na spód (jak tasowanie odbitek).
export default function PhotoStack({ photos, n, label }: { photos: string[]; n: number; label: string }) {
  const [top, setTop] = useState(0);
  const len = photos.length;
  const go = (d: number) => setTop((t) => (t + d + len) % len);
  const x0 = useRef<number | null>(null);
  return (
    <div className="pstack" data-reveal>
      <div className="pstack-deck" onClick={() => go(1)} onTouchStart={(e) => (x0.current = e.touches[0].clientX)} onTouchEnd={(e) => { if (x0.current == null) return; const dx = e.changedTouches[0].clientX - x0.current; x0.current = null; if (Math.abs(dx) > 40) { e.preventDefault(); go(dx < 0 ? 1 : -1); } }} role="button" tabIndex={0} aria-label={`${label}: następne zdjęcie`}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "Enter") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        {photos.map((src, i) => {
          const pos = (i - top + len) % len; // 0 = na wierzchu
          const vis = pos < 4;
          const rot = [0, -4, 3.5, -2][pos] ?? 0;
          const dx = [0, -14, 16, -6][pos] ?? 0;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={pos === 0 ? label : ""} loading="lazy" decoding="async" draggable={false}
              style={{ zIndex: len - pos, opacity: vis ? 1 : 0, transform: `translate(${dx}px, ${pos * 10}px) rotate(${rot}deg) scale(${1 - pos * 0.035})`, filter: pos ? `brightness(${0.55 - pos * 0.08})` : "none" }} />
          );
        })}
        <span className="band-n">#{n}</span>
        {len > 1 && (
          <>
            <button type="button" className="pstack-arw l" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Poprzednie zdjęcie"><Arrow dir="left" /></button>
            <button type="button" className="pstack-arw r" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Następne zdjęcie"><Arrow /></button>
          </>
        )}
      </div>
      {len > 1 && (
        <div className="pstack-nav">
          <div className="pstack-dots" aria-hidden="true">
            {photos.map((p, i) => <i key={p} className={i === top ? "on" : ""} />)}
          </div>
          <span>{top + 1} / {len} · przesuń lub kliknij</span>
        </div>
      )}
    </div>
  );
}
