// Nagrania z sesji Tirenders / 2Real (dysk klienta), przycięte i podbarwione pod stronę.
// Pliki leżą w public/video: .mp4 (H.264, bez dźwięku) + plakat .mp4.jpg.

export type Clip = { src: string; poster: string };

const clip = (name: string): Clip => ({ src: `/video/${name}.mp4`, poster: `/video/${name}.mp4.jpg` });

// Showreel „W akcji” na stronie głównej (prawdziwe M4 na torze + stanowiska M4 i E46).
export const REEL = clip("reel");

// Pętle na stronach stanowisk. Pozostałe stanowiska dostaną nagrania po sesji zdjęciowej.
export const SIM_CLIPS: Record<string, Clip | undefined> = {
  "bmw-m4": clip("bmw-m4"),
  "bmw-e46": clip("bmw-e46"),
};

// Rolki w pionie na stronie głównej i w galerii: pliki z folderu klienta „Rolki na stronę” (9.12.2026),
// 720x1280 H.264 z dźwiękiem, w public/video/rolki. Pierwsze 3 są w siatce, wszystkie w pełnoekranowym podglądzie.
const rolka = (n: string, title: string) => ({ src: `/video/rolki/${n}.mp4`, poster: `/video/rolki/${n}.webp`, title });
export const REELS: (Clip & { title: string })[] = [
  rolka("r01", "2Real Simracing"),
  rolka("r04", "Motion 5DOF"),
  rolka("r05", "BMW E46"),
  rolka("r03", "BMW M4 F82"),
  rolka("r07", "BMW M4 F82"),
  rolka("r02", "Już lecę"),
  rolka("r06", "BMW E46"),
  rolka("r08", "BMW M4 F82"),
  rolka("r10", "Dokładnie po to"),
  rolka("r11", "BMW E46"),
  rolka("r09", "2Real Simracing"),
  rolka("r12", "2Real Simracing"),
];
