"use client";
import Arrow from "@/components/Arrow";

import { useCallback, useEffect, useRef, useState } from "react";
import { REELS } from "@/config/media";
import { SITE } from "@/config/site";

// Rolki: 3 obok siebie (bez przewijania w bok), reszta na Instagramie.
// Kliknięcie otwiera rolkę na cały ekran; dalej przewijasz w górę i w dół jak na TikToku.
export default function ReelStrip({ lang }: { lang: "pl" | "en" }) {
  const pl = lang === "pl";
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);

  // podglądy w siatce grają bez dźwięku, tylko gdy są na ekranie i nic nie jest otwarte
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vids = Array.from(grid.current!.querySelectorAll("video"));
    if (open !== null) {
      vids.forEach((v) => v.pause());
      return;
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) {
            if (v.preload !== "auto") v.preload = "auto";
            v.play().catch(() => {});
          } else v.pause();
        }),
      { threshold: 0.3 },
    );
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, [open]);

  return (
    <div className="wrap">
      <div className="rs" ref={grid}>
        {REELS.slice(0, 3).map((r, i) => (
          <button type="button" className="rs-item" key={r.src + i} onClick={() => setOpen(i)} aria-label={pl ? `Otwórz rolkę: ${r.title}` : `Open reel: ${r.title}`} data-reveal data-delay={i * 80}>
            <video src={r.src} poster={r.poster} muted loop playsInline preload="none" aria-hidden="true" />
            <span className="rs-play" aria-hidden="true"><Arrow dir="play" /></span>
            <span className="rs-cap">{r.title}</span>
          </button>
        ))}
      </div>
      <a className="rs-ig" href={SITE.instagram.salon} target="_blank" rel="noreferrer" data-reveal>
        <span>{pl ? "Reszta rolek na Instagramie" : "More reels on Instagram"}</span>
        <b>@2realsimracing <Arrow dir="out" /></b>
      </a>
      {open !== null && <Feed start={open} onClose={close} pl={pl} />}
      <style jsx>{`
        .rs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(8px, 1.4vw, 18px); max-width: 1000px; margin: 0 auto; }
        .rs-item { position: relative; aspect-ratio: 9 / 16; padding: 0; border: 1px solid var(--line); border-radius: clamp(12px, 1.6vw, 22px); overflow: hidden; background: #0b0b0b; cursor: pointer; color: #fff; font: inherit; }
        .rs-item video { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .6s cubic-bezier(.16,1,.3,1); }
        .rs-item:hover video { transform: scale(1.04); }
        .rs-play { position: absolute; left: 50%; top: 50%; width: clamp(40px, 5vw, 64px); aspect-ratio: 1; transform: translate(-50%, -50%); display: grid; place-items: center; border-radius: 50%; background: rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.4); backdrop-filter: blur(8px); font-size: clamp(12px, 1.4vw, 18px); padding-left: 3px; transition: background .2s, transform .3s; }
        .rs-item:hover .rs-play { background: var(--red); transform: translate(-50%, -50%) scale(1.08); }
        .rs-cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 30px 12px 12px; text-align: left; font-size: clamp(11px, 1.1vw, 14px); font-weight: 600; background: linear-gradient(transparent, rgba(0,0,0,.75)); }
        .rs-ig { display: flex; justify-content: space-between; align-items: center; gap: 16px; max-width: 1000px; margin: 14px auto 0; padding: 18px 22px; border-radius: 16px; border: 1px solid var(--line); color: #fff; text-decoration: none; background: radial-gradient(120% 200% at 100% 0%, rgba(255,42,42,.3), transparent 55%), #070707; }
        .rs-ig span { color: var(--muted); font-size: 14px; }
        .rs-ig b { font-weight: 500; font-size: clamp(16px, 1.6vw, 20px); }
        .rs-ig:hover { border-color: rgba(255,255,255,.4); }
      `}</style>
    </div>
  );
}

function Feed({ start, onClose, pl }: { start: number; onClose: () => void; pl: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = box.current!;
    el.scrollTo({ top: start * el.clientHeight });
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const vids = Array.from(el.querySelectorAll("video"));
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) {
            v.currentTime = 0;
            v.play().catch(() => {
              v.muted = true;
              setMuted(true);
              v.play().catch(() => {});
            });
            setPaused(false);
          } else v.pause();
        }),
      { root: el, threshold: 0.6 },
    );
    vids.forEach((v) => io.observe(v));
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") el.scrollBy({ top: el.clientHeight, behavior: "smooth" });
      if (e.key === "ArrowUp") el.scrollBy({ top: -el.clientHeight, behavior: "smooth" });
    };
    document.addEventListener("keydown", key);
    return () => {
      io.disconnect();
      document.removeEventListener("keydown", key);
      document.documentElement.style.overflow = prev;
    };
  }, [start, onClose]);

  useEffect(() => {
    box.current!.querySelectorAll("video").forEach((v) => (v.muted = muted));
  }, [muted]);

  const toggle = (v: HTMLVideoElement) => {
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <div className="feed" role="dialog" aria-modal="true" aria-label={pl ? "Rolki" : "Reels"}>
      <div className="feed-scroll" ref={box}>
        {REELS.map((r, i) => (
          <section className="feed-page" key={r.src + i}>
            <video src={r.src} poster={r.poster} loop playsInline preload={Math.abs(i - start) <= 1 ? "auto" : "metadata"} muted={muted} onClick={(e) => toggle(e.currentTarget)} />
            <div className="feed-cap">
              <b>{r.title}</b>
              <span>2Real Simracing · Warszawa</span>
            </div>
          </section>
        ))}
        <section className="feed-page feed-end">
          <p>{pl ? "Więcej rolek znajdziesz na naszym Instagramie" : "Find more reels on our Instagram"}</p>
          <a href={SITE.instagram.salon} target="_blank" rel="noreferrer">@2realsimracing <Arrow dir="out" /></a>
          <a href="/rezerwacja" className="feed-book">{pl ? "Zarezerwuj jazdę" : "Book a drive"}</a>
        </section>
      </div>
      {paused && <span className="feed-paused" aria-hidden="true"><Arrow dir="play" /></span>}
      <button type="button" className="feed-x" onClick={onClose} aria-label={pl ? "Zamknij" : "Close"}>×</button>
      <button type="button" className="feed-snd" onClick={() => setMuted(!muted)} aria-pressed={!muted}>
        {muted ? (pl ? "Włącz dźwięk" : "Sound on") : pl ? "Wycisz" : "Mute"}
      </button>
      <span className="feed-hint" aria-hidden="true">{pl ? "Przewiń w górę lub w dół" : "Swipe up or down"}</span>
      <style jsx>{`
        .feed { position: fixed; inset: 0; z-index: 300; background: #000; animation: fIn .25s ease; }
        @keyframes fIn { from { opacity: 0; } }
        .feed-scroll { height: 100%; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; }
        .feed-scroll::-webkit-scrollbar { display: none; }
        .feed-page { position: relative; height: 100svh; scroll-snap-align: start; scroll-snap-stop: always; display: grid; place-items: center; }
        .feed-page video { height: 100%; width: 100%; max-width: calc(100svh * 9 / 16); object-fit: cover; background: #000; cursor: pointer; }
        .feed-cap { position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); width: min(100%, calc(100svh * 9 / 16)); padding: 60px 20px max(28px, env(safe-area-inset-bottom)); display: grid; gap: 4px; background: linear-gradient(transparent, rgba(0,0,0,.8)); pointer-events: none; }
        .feed-cap b { font-size: 17px; }
        .feed-cap span { font-size: 13px; color: rgba(255,255,255,.7); }
        .feed-end { gap: 18px; align-content: center; text-align: center; padding: 20px; }
        .feed-end p { color: rgba(255,255,255,.7); max-width: 26ch; margin: 0; font-size: 18px; }
        .feed-end a { color: #fff; font-size: 26px; text-decoration: none; }
        .feed-end .feed-book { font-size: 15px; background: #fff; color: #000; border-radius: 999px; padding: 14px 26px; font-weight: 600; }
        .feed-x { position: absolute; top: max(16px, env(safe-area-inset-top)); right: 16px; width: 48px; height: 48px; border-radius: 50%; border: 1px solid rgba(255,255,255,.35); background: rgba(0,0,0,.45); color: #fff; font-size: 26px; cursor: pointer; backdrop-filter: blur(8px); }
        .feed-snd { position: absolute; top: max(16px, env(safe-area-inset-top)); left: 16px; height: 48px; padding: 0 18px; border-radius: 999px; border: 1px solid rgba(255,255,255,.35); background: rgba(0,0,0,.45); color: #fff; font: inherit; font-size: 13px; cursor: pointer; backdrop-filter: blur(8px); }
        .feed-paused { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; background: rgba(0,0,0,.45); font-size: 26px; padding-left: 4px; pointer-events: none; }
        .feed-hint { position: absolute; right: 22px; bottom: 26px; font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.5); pointer-events: none; }
        @media (max-width: 700px) { .feed-hint { display: none; } .feed-page video { max-width: none; } }
      `}</style>
    </div>
  );
}
