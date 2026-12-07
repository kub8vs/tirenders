import { SITE } from "@/config/site";

// Statyczna mapa (kafelki OpenStreetMap zapisane na naszym serwerze, bez Google i bez śledzenia).
// Pinezki liczone z współrzędnych w SITE.geo, więc wystarczy podmienić współrzędne parkingu.
const MAPS = {
  big: { src: "/img/mapa-big.webp", w: 1200, h: 760, n: 52.180616100132696, s: 52.1756160474102, west: 20.98962664604187, e: 21.002501249313354 },
  mini: { src: "/img/mapa-mini.webp", w: 800, h: 500, n: 52.18197128075696, s: 52.175392347705504, west: 20.987470149993896, e: 21.00463628768921 },
};
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

export default function SalonMap({ size = "big", lang }: { size?: "big" | "mini"; lang: "pl" | "en" }) {
  const m = MAPS[size];
  const pos = (p: { lat: number; lon: number }) => ({
    left: `${((p.lon - m.west) / (m.e - m.west)) * 100}%`,
    top: `${((merc(m.n) - merc(p.lat)) / (merc(m.n) - merc(m.s))) * 100}%`,
  });
  const pins = [
    { key: "salon", p: SITE.geo.salon, label: "2Real Simracing", cls: "" },
    ...(SITE.geo.parking ? [{ key: "parking", p: SITE.geo.parking, label: lang === "pl" ? "Parking" : "Parking", cls: "is-parking" }] : []),
  ];
  const q = encodeURIComponent(SITE.address ?? "Postępu 11, Warszawa");
  return (
    <figure className={`salon-map salon-map-${size}`} style={{ aspectRatio: `${m.w} / ${m.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.src} alt={lang === "pl" ? "Mapa dojazdu: ul. Postępu 11, Warszawa" : "Map: Postępu 11, Warsaw"} loading="lazy" decoding="async" />
      {pins.map((x) => (
        <span key={x.key} className={`map-pin ${x.cls}`} style={pos(x.p)}>
          <i aria-hidden="true">{x.key === "parking" ? "P" : ""}</i>
          <b>{x.label}</b>
        </span>
      ))}
      <figcaption>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">Google Maps ↗</a>
        <a href={`https://maps.apple.com/?daddr=${q}`} target="_blank" rel="noopener noreferrer">Apple Maps ↗</a>
        <small>© OpenStreetMap</small>
      </figcaption>
    </figure>
  );
}
