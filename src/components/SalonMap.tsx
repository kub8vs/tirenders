import Arrow from "@/components/Arrow";
import { SITE } from "@/config/site";

// Mapa dojazdu: kafelki OpenStreetMap zapisane u nas (bez Google i bez śledzenia) + nasza trasa i pinezki.
// Trasa i punkty są w SITE.geo; „Wyznacz trasę” prowadzi prosto na parking.
const MAP = { src: "/img/mapa-dojazd.webp", w: 1000, h: 800, n: 52.179813497962805, s: 52.177181913843924, west: 20.992931127548218, e: 20.998295545578003 };
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const X = (lon: number) => ((lon - MAP.west) / (MAP.e - MAP.west)) * MAP.w;
const Y = (lat: number) => ((merc(MAP.n) - merc(lat)) / (merc(MAP.n) - merc(MAP.s))) * MAP.h;

export function routeUrl() {
  const p = SITE.geo.parking ?? SITE.geo.salon;
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}&travelmode=driving`;
}

export default function SalonMap({ size = "big", lang }: { size?: "big" | "mini"; lang: "pl" | "en" }) {
  const pl = lang === "pl";
  const g = SITE.geo;
  const park = g.parking ?? g.salon;
  const pins = [
    { key: "salon", p: g.salon, label: "2Real Simracing", cls: "" },
    { key: "parking", p: park, label: pl ? "Parking dla gości" : "Guest parking", cls: "is-parking" },
    { key: "entrance", p: g.entrance, label: pl ? "Wejście" : "Entrance", cls: "is-door" },
  ];
  const path = g.route.map(([la, lo], i) => `${i ? "L" : "M"}${X(lo).toFixed(1)} ${Y(la).toFixed(1)}`).join(" ");
  const gate = g.route[13];
  return (
    <figure className={`salon-map salon-map-${size}`}>
      <div className="salon-map-canvas" style={{ aspectRatio: `${MAP.w} / ${MAP.h}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MAP.src} alt={pl ? "Mapa dojazdu: wjazd z Marynarskiej w Postępu, brama, parking za budynkiem przy Postępu 11" : "Map: from Marynarska into Postępu, through the gate, parking behind Postępu 11"} loading="lazy" decoding="async" />
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden="true">
          <path d={path} className="route-glow" />
          <path d={path} className="route-line" />
          {gate && (
            <g transform={`translate(${X(gate[1])} ${Y(gate[0])})`}>
              <circle r="9" className="route-gate" />
            </g>
          )}
        </svg>
        {gate && (
          <span className="map-note" style={{ left: `${(X(gate[1]) / MAP.w) * 100}%`, top: `${(Y(gate[0]) / MAP.h) * 100}%` }}>
            {pl ? "Brama: skręć tutaj" : "Gate: turn here"}
          </span>
        )}
        {pins.map((x) => (
          <span key={x.key} className={`map-pin ${x.cls}`} style={{ left: `${(X(x.p.lon) / MAP.w) * 100}%`, top: `${(Y(x.p.lat) / MAP.h) * 100}%` }}>
            <i aria-hidden="true" />
            <b>{x.label}</b>
          </span>
        ))}
      </div>
      <ul className="map-legend">
        <li><i className="lg-route" />{pl ? "Trasa wjazdu" : "Drive-in route"}</li>
        <li><i className="lg-gate" />{pl ? "Brama" : "Gate"}</li>
        <li><i className="lg-park" />{pl ? "Parking" : "Parking"}</li>
        <li><i className="lg-door" />{pl ? "Wejście" : "Entrance"}</li>
        <li><i className="lg-salon" />2Real</li>
      </ul>
      <figcaption>
        <a href={routeUrl()} target="_blank" rel="noopener noreferrer" className="map-go">{pl ? "Wyznacz trasę na parking" : "Directions to parking"} <Arrow dir="out" /></a>
        <a href={`https://maps.apple.com/?daddr=${park.lat},${park.lon}&dirflg=d`} target="_blank" rel="noopener noreferrer">Apple Maps <Arrow dir="out" /></a>
        <small>© OpenStreetMap</small>
      </figcaption>
    </figure>
  );
}
