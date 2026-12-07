// Jedno miejsce na dane, które Tirenders jeszcze potwierdza.
// Wszystko oznaczone TODO to wartości przykładowe.

export const SITE = {
  brand: "Tirenders",
  salon: "2Real Simracing",
  city: "Warszawa",
  openingDate: "2026-12-11", // TODO: potwierdzić godzinę otwarcia
  address: "ul. Postępu 11, 02-676 Warszawa" as string | null,
  phone: "+48 733 675 464" as string | null,
  email: "2realsimracing@gmail.com",
  company: "SDRC sp. z o.o., ul. Błońska 8, 05-820 Piastów, NIP 5342707515",
  instagram: {
    tirenders: "https://www.instagram.com/tirenders_/",
    salon: "https://www.instagram.com/2realsimracing/",
    himera: "https://www.instagram.com/x.himera/",
  },
  himeraShop: "https://himeradrop.com",
  timezone: "Europe/Warsaw",
  // Mapa dojazdu (rysunek kuba 7.12.2026): wjazd z Marynarskiej w Postępu, brama przy eventAV, parking za budynkiem.
  // „Wyznacz trasę” prowadzi na parking (współrzędne od kuba), nie na sam adres.
  geo: {
    salon: { lat: 52.177902, lon: 20.995407 },
    parking: { lat: 52.177716, lon: 20.995699 } as { lat: number; lon: number } | null,
    entrance: { lat: 52.177601, lon: 20.996059 },
    route: [[52.179794, 20.994862], [52.179704, 20.995528], [52.179593, 20.995983], [52.179472, 20.996286], [52.179426, 20.996438], [52.179416, 20.996741], [52.179314, 20.997013], [52.179165, 20.997059], [52.178998, 20.996953], [52.178831, 20.996832], [52.178608, 20.996741], [52.178441, 20.99671], [52.178273, 20.996589], [52.178153, 20.996407], [52.178218, 20.996134], [52.178227, 20.99574], [52.178301, 20.995528], [52.178273, 20.995407], [52.178106, 20.995286], [52.17792, 20.995165], [52.177809, 20.995134], [52.177772, 20.995286], [52.177716, 20.995699]] as [number, number][],
  },
  vatRate: 23,
};

// Godziny otwarcia wg regulaminu (§ 7, 1.12.2026): 0 = niedziela … 6 = sobota.
export const HOURS: Record<number, { open: string; close: string } | null> = {
  0: { open: "11:00", close: "22:00" },
  1: { open: "15:00", close: "22:00" },
  2: { open: "15:00", close: "22:00" },
  3: { open: "15:00", close: "22:00" },
  4: { open: "15:00", close: "22:00" },
  5: { open: "14:00", close: "23:00" },
  6: { open: "11:00", close: "23:00" },
};

export const BOOKING = {
  durations: [15, 30, 60, 90, 120] as const,
  slotStepMin: 15, // sesje startują co 15 min
  bufferMin: 15, // przerwa po każdej sesji (ankieta: 15–20 min)
  minLeadMin: 60, // najpóźniej godzinę przed
  maxDaysAhead: 14, // maks. 2 tygodnie do przodu (regulamin § 5 ust. 2)
  firstDay: "2026-12-11", // online nie da się zarezerwować wcześniej (otwarcie publiczne); obsługa w panelu może
  holdMin: 10, // tyle czasu slot czeka na płatność
  payLinkHours: 24, // rezerwacja przez telefon: tyle czasu klient ma na zapłatę linkiem z SMS-a (maks. 24 h)
  freeCancelHours: 3, // regulamin § 8: co najmniej 3 h przed: odwołanie i zwrot 100%
  rescheduleHours: 0, // później: zmiana terminu aż do startu sesji (bez limitu zmian)
  arriveEarlyMin: 15, // prosimy być w salonie 15 min przed startem
};

export type PriceGroup = "STANDARD" | "PREMIUM" | "GT3" | "MOTION5" | "MOTION6";
export type Duration = (typeof BOOKING.durations)[number];

// Cennik od klienta („Godziny otwarcia i cennik salonu”, 7.12.2026). Kwoty brutto w PLN za jedno stanowisko.
// Grupa GT3 = stanowisko „Formuła 1” (id zostaje "gt3", bo tak jest w bazie). PREMIUM = Nissan 370Z.
export const GLOVES_PRICE = 5;
export const PRICES: Record<PriceGroup, Record<Duration, number>> = {
  STANDARD: { 15: 69, 30: 119, 60: 189, 90: 269, 120: 339 },
  PREMIUM: { 15: 79, 30: 129, 60: 219, 90: 319, 120: 399 },
  GT3: { 15: 49, 30: 69, 60: 119, 90: 179, 120: 238 },
  MOTION5: { 15: 79, 30: 129, 60: 219, 90: 319, 120: 399 },
  MOTION6: { 15: 99, 30: 169, 60: 289, 90: 399, 120: 499 },
};
/** Cena do wyświetlenia: 178,5 → „178,50”, 69 → „69”. */
export const zl = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));

export type SimDef = {
  id: string;
  name: string;
  body: { pl: string; en: string };
  priceGroup: PriceGroup;
  status: "ACTIVE" | "COMING_SOON" | "OUT_OF_SERVICE";
  dof: number | null;
  // Tryby jazdy: drift wymaga hamulca ręcznego i sprzęgła, więc nie wszędzie się da.
  modes: ("drift" | "race")[];
  photo: string;
  // pozycja na planie salonu (0–100)
  plan: { x: number; y: number; r: number };
};

// 7 stanowisk wg Tirenders (14.10.2026): BMW E46 dołączyło jako trzecia karoseria.
export const SIMULATORS: SimDef[] = [
  { id: "bmw-m4", name: "BMW M4 F82", body: { pl: "Pełna karoseria BMW M4 F82, oryginalny kokpit", en: "Full BMW M4 F82 body, original cockpit" }, priceGroup: "STANDARD", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/foto/salon-m4-ekrany.webp", plan: { x: 13, y: 26, r: -8 } },
  { id: "bmw-e46", name: "BMW E46", body: { pl: "Pełna karoseria BMW E46, oryginalny kokpit", en: "Full BMW E46 body, original cockpit" }, priceGroup: "STANDARD", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/foto/salon-e46-kokpit.webp", plan: { x: 18, y: 64, r: -4 } },
  { id: "dof5-a", name: "Motion 5DOF #1", body: { pl: "Platforma ruchu 5DOF: czujesz każdy krawężnik", en: "5DOF motion platform: feel every kerb" }, priceGroup: "MOTION5", status: "ACTIVE", dof: 5, modes: ["race"], photo: "/img/foto/salon-platformy-ruchu.webp", plan: { x: 37, y: 22, r: 0 } },
  { id: "dof5-b", name: "Motion 5DOF #2", body: { pl: "Druga platforma 5DOF: ścigaj się z kumplem obok", en: "Second 5DOF rig: race your mate side by side" }, priceGroup: "MOTION5", status: "ACTIVE", dof: 5, modes: ["drift", "race"], photo: "/img/foto/kokpit-symulator.webp", plan: { x: 62, y: 22, r: 0 } },
  { id: "dof6", name: "Motion 6DOF", body: { pl: "Pełne 6 stopni swobody. Najmocniejsze stanowisko w salonie", en: "Full 6 degrees of freedom. The heaviest hitter in the room" }, priceGroup: "MOTION6", status: "ACTIVE", dof: 6, modes: ["drift", "race"], photo: "/img/foto/salon-platforma-6dof.webp", plan: { x: 87, y: 26, r: 8 } },
  { id: "gt3", name: "Formuła 1", body: { pl: "Kokpit bolidu Formuły 1: pozycja jak w bolidzie, kierownica formułowa", en: "Formula 1 cockpit: single-seater driving position, formula wheel" }, priceGroup: "GT3", status: "ACTIVE", dof: null, modes: ["race"], photo: "/img/foto/symulator-transport.webp", plan: { x: 50, y: 62, r: 0 } },
  { id: "nissan-370z", name: "Nissan 370Z", body: { pl: "Pełna karoseria Nissana 370Z, oryginalny kokpit", en: "Full Nissan 370Z body, original cockpit" }, priceGroup: "PREMIUM", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/foto/salon-370z.webp", plan: { x: 82, y: 64, r: 4 } },
];

export const simById = (id: string) => SIMULATORS.find((s) => s.id === id);
export const priceFor = (group: PriceGroup, d: Duration) => PRICES[group][d];

// Rabaty grupowe (14.10.2026): kilka stanowisk na tę samą godzinę w jednej rezerwacji.
// Cały salon = wszystkie aktywne stanowiska naraz. Rabat nie łączy się z kodem: liczy się większy.
export const GROUP_DISCOUNTS = [
  { min: 3, percent: 10 },
  { min: 5, percent: 15 },
] as const;
export const WHOLE_SALON_PERCENT = 25;
export const activeSims = () => SIMULATORS.filter((s) => s.status === "ACTIVE");
export function groupPercent(count: number) {
  if (count >= 2 && count >= activeSims().length) return WHOLE_SALON_PERCENT;
  return GROUP_DISCOUNTS.reduce((p, t) => (count >= t.min ? t.percent : p), 0 as number);
}
