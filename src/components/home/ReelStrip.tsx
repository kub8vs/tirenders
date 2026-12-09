"use client";

import { useEffect, useRef, useState } from "react";
import { REELS } from "@/config/media";
import { SITE } from "@/config/site";

// Rolki w pionie (9:16), przewijane w bok jak galeria. Grają bez dźwięku, gdy są na ekranie;
// stuknięcie w rolkę włącza dźwięk tylko w niej.
export default function ReelStrip({ lang }: { lang: "pl" | "en" }) {
  const pl = lang === "pl";
  const track = useRef<HTMLDivElement>(null);
  const [sound, setSound] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vids = Array.from(track.current!.querySelectorAll("video"));
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) {
            if (v.preload !== "auto") v.preload = "auto";
            v.play().catch(() => {});
          } else v.pause();
        }),
      { threshold: 0.4 },
    );
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    track.current!.querySelectorAll("video").forEach((v, i) => (v.muted = sound !== i));
  }, [sound]);
  const go = (dir: number) => {
    const el = track.current!;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 640), behavior: "smooth" });
  };
  return (
    <div className="rs">
      <div className="rs-track" ref={track}>
        {REELS.map((r, i) => (
          <figure className={`rs-item ${sound === i ? "on" : ""}`} key={r.src + i} data-reveal data-delay={i * 80}>
            <video src={r.src} poster={r.poster} muted loop playsInline preload="none" onClick={() => setSound(sound === i ? null : i)} aria-label={r.title} />
            <figcaption>
              <b>{r.title}</b>
              <button type="button" onClick={() => setSound(sound === i ? null : i)} aria-pressed={sound === i}>
                {sound === i ? (pl ? "Wycisz" : "Mute") : pl ? "Dźwięk" : "Sound"}
              </button>
            </figcaption>
          </figure>
        ))}
        <a className="rs-item rs-more" href={SITE.instagram.salon} target="_blank" rel="noreferrer">
          <span>{pl ? "Więcej rolek" : "More reels"}</span>
          <b>@2realsimracing ↗</b>
        </a>
      </div>
      <div className="rs-nav">
        <button type="button" onClick={() => go(-1)} aria-label={pl ? "Poprzednie" : "Previous"}>←</button>
        <button type="button" onClick={() => go(1)} aria-label={pl ? "Następne" : "Next"}>→</button>
      </div>
      <style jsx>{`
        .rs { position: relative; }
        .rs-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px max(var(--gutter), calc((100vw - 1480px) / 2 + var(--gutter))) 18px; scrollbar-width: none; }
        .rs-track::-webkit-scrollbar { display: none; }
        .rs-item { position: relative; flex: 0 0 clamp(210px, 22vw, 300px); aspect-ratio: 9 / 16; margin: 0; border-radius: 20px; overflow: hidden; background: #0b0b0b; border: 1px solid var(--line); scroll-snap-align: center; }
        .rs-item video { width: 100%; height: 100%; object-fit: cover; display: block; cursor: pointer; }
        .rs-item.on { border-color: var(--red); }
        figcaption { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: end; gap: 10px; padding: 40px 14px 14px; background: linear-gradient(transparent, rgba(0,0,0,.75)); }
        figcaption b { font-size: 14px; font-weight: 600; }
        figcaption button { font: inherit; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #fff; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.3); border-radius: 999px; padding: 7px 12px; cursor: pointer; backdrop-filter: blur(8px); }
        .rs-more { display: grid; place-content: center; gap: 8px; text-align: center; color: #fff; text-decoration: none; background: radial-gradient(120% 80% at 50% 0%, rgba(255,42,42,.35), transparent 60%), #070707; }
        .rs-more span { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
        .rs-more b { font-size: 20px; font-weight: 500; }
        .rs-nav { display: flex; gap: 8px; justify-content: flex-end; padding: 0 max(var(--gutter), calc((100vw - 1480px) / 2 + var(--gutter))); }
        .rs-nav button { width: 52px; height: 52px; border-radius: 50%; border: 1px solid var(--line-2); background: transparent; color: #fff; font-size: 18px; cursor: pointer; }
        .rs-nav button:hover { background: #fff; color: #000; }
      `}</style>
    </div>
  );
}
