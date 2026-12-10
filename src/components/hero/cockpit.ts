// Zdjęcie kokpitu: prawdziwe BMW M4 F82 z salonu (zdjęcie z sesji DSC07889), ekrany przezroczyste.
// Jednostki logiczne 1024 × 1123 (plik 2560 × 2807), rozciągnięte jak object-fit: cover.
// Ten sam układ liczy Hero (pozycja zdjęcia i ekranu zegarów) i scena WebGL (tor widoczny w szybie).

export const COCKPIT = {
  src: "/img/kokpit-f82.webp",
  srcMobile: "/img/kokpit-f82-m.webp",
  glass: "/img/kokpit-f82-szyba.webp",
  w: 1024,
  h: 1123,
  focusX: 512, // kierownica: na wąskich ekranach kadr trzyma ją na środku
  focusY: 392, // na szerokich: ekrany + zegary
  aimX: 527, // punkt na wprost kierowcy (koniec prostej na ekranie), tu kamera patrzy w trakcie startu
  aimY: 307,
  glassH: 420, // wysokość ekranów w jednostkach zdjęcia
  // zegary: środek i długość wskazówki (jednostki zdjęcia), kąt od pionu w stopniach
  speedo: { x: 436.1, y: 602, len: 43, a0: -116.4, perKmh: 0.713, max: 330 },
  tacho: { x: 575.8, y: 602, len: 46.5, a0: -100, perRpm: 0.0258, max: 8000 },
  speedTxt: { x: 507.2, y: 640.3 },
  gearTxt: { x: 571.9, y: 641.1 },
  exitAt: 3.4, // s po zielonym świetle kokpit znika
};

export function cockpitBox(vw: number, vh: number) {
  // zapas: przeciążenie i drgania lekko zmniejszają/przesuwają zdjęcie, krawędzie nie mogą odsłonić toru
  // (na szerokich ekranach mniejszy, żeby zmieściły się ekrany i zegary)
  const s = Math.max(vw / COCKPIT.w, vh / COCKPIT.h) * (vw > vh ? 1.015 : 1.04);
  const w = COCKPIT.w * s;
  const h = COCKPIT.h * s;
  const x = Math.min(0, Math.max(vw - w, vw / 2 - COCKPIT.focusX * s));
  const y = Math.min(0, Math.max(vh - h, vh / 2 - COCKPIT.focusY * s));
  return { s, x, y, w, h };
}
