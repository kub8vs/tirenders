"use client";

import { useEffect, useRef, useState } from "react";

// Licznik kilometrów E46: bębny cyfr kręcą się do 30 000, gdy licznik wjedzie w ekran.
export default function Odometer({ value = 30000, label = "km" }: { value?: number; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 2200);
        setN(Math.round(value * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  const digits = String(n).padStart(String(value).length, "0").split("");
  return (
    <div className="odo" ref={ref} aria-label={`${value.toLocaleString("pl-PL")} ${label}`}>
      <div className="odo-drums" aria-hidden="true">
        {digits.map((d, i) => (
          <span key={i} className="drum">
            <span className="strip" style={{ transform: `translateY(-${Number(d) * 10}%)` }}>
              {Array.from({ length: 10 }, (_, k) => <i key={k}>{k}</i>)}
            </span>
          </span>
        ))}
        <em>{label}</em>
      </div>
      <style jsx>{`
        .odo-drums { display: inline-flex; align-items: center; gap: 4px; padding: 10px 14px; border-radius: 14px; background: #050505; border: 1px solid var(--line-2); box-shadow: inset 0 0 30px rgba(255,140,40,.08); }
        .drum { width: clamp(30px, 4vw, 52px); height: clamp(46px, 6vw, 76px); overflow: hidden; border-radius: 6px; background: linear-gradient(#111, #1c1c1c 50%, #111); position: relative; }
        .drum::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(0,0,0,.6), transparent 30%, transparent 70%, rgba(0,0,0,.6)); }
        .strip { display: grid; transition: transform .12s linear; }
        .strip i { height: clamp(46px, 6vw, 76px); display: grid; place-items: center; font-style: normal; font-variant-numeric: tabular-nums; font-size: clamp(28px, 3.8vw, 50px); font-weight: 500; color: #ffb36b; text-shadow: 0 0 14px rgba(255,140,40,.45); }
        em { font-style: normal; margin-left: 8px; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); }
      `}</style>
    </div>
  );
}
