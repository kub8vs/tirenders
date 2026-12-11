// Kokpit: prawdziwe BMW M4 F82 z salonu (zdjęcie z sesji DSC07889: kierownica i zegary wklejone 1:1),
// poszerzone do 16:9 o drzwi, konsolę i szybę auta; przednia szyba przezroczysta, boczna przyciemniona.
// Jednostki logiczne 1024 × 576 (plik 3840 × 2160), rozciągnięte jak object-fit: cover.
// Ten sam układ liczy Hero (pozycja zdjęcia i ekranu zegarów) i scena WebGL (tor widoczny w szybie).

export const COCKPIT = {
  src: "/img/kokpit-f82.webp",
  srcMobile: "/img/kokpit-f82-m.webp",
  glass: "/img/kokpit-f82-szyba.webp",
  w: 1024,
  h: 576,
  focusX: 507, // kierownica: na wąskich ekranach kadr trzyma ją na środku
  focusY: 300,
  aimX: 507, // punkt na wprost kierowcy, tu kamera patrzy w trakcie startu
  aimY: 160,
  glassH: 196, // wysokość przedniej szyby w jednostkach zdjęcia
  // zegary: środek i długość wskazówki (jednostki zdjęcia), kąt od pionu w stopniach
  speedo: { x: 469.2, y: 260.7, len: 21.2, a0: -116.4, perKmh: 0.713, max: 330 },
  tacho: { x: 537.7, y: 259.7, len: 22.9, a0: -100, perRpm: 0.0258, max: 8000 },
  speedTxt: { x: 504.3, y: 278.7 },
  gearTxt: { x: 536, y: 278.6 },
  exitAt: 3.4, // s po zielonym świetle kokpit znika
};

export function cockpitBox(vw: number, vh: number) {
  // zapas: przeciążenie i drgania lekko zmniejszają/przesuwają zdjęcie, krawędzie nie mogą odsłonić toru
  // (na szerokich ekranach mniejszy, żeby zmieściły się ekrany i zegary)
  const s = Math.max(vw / COCKPIT.w, vh / COCKPIT.h) * (vw > vh ? 1.02 : 1.07);
  const w = COCKPIT.w * s;
  const h = COCKPIT.h * s;
  const x = Math.min(0, Math.max(vw - w, vw / 2 - COCKPIT.focusX * s));
  const y = Math.min(0, Math.max(vh - h, vh / 2 - COCKPIT.focusY * s));
  return { s, x, y, w, h };
}
