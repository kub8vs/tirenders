// Jedno miejsce na dane, które Tirenders jeszcze potwierdza.
// Wszystko oznaczone TODO to wartości przykładowe.

export const SITE = {
  brand: "Tirenders",
  salon: "2Real Simracing",
  city: "Warszawa",
  openingDate: "2026-12-11", // TODO: potwierdzić godzinę otwarcia
  address: "ul. Postępu 11, 02-676 Warszawa" as string | null,
  phone: "+48 511 019 640" as string | null,
  /** Numery do rezerwacji całego salonu / eventów (kub 10.12): oba. */
  groupPhones: ["+48 511 019 640", "+48 733 675 464"],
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
    salon: { lat: 52.177659, lon: 20.995879 }, // między parkingiem a wejściem (kub 9.12)
    parking: { lat: 52.177716, lon: 20.995699 } as { lat: number; lon: number } | null,
    entrance: { lat: 52.177601, lon: 20.996059 },
    route: [[52.179794, 20.994862], [52.179704, 20.995528], [52.179593, 20.995983], [52.179472, 20.996286], [52.179426, 20.996438], [52.179416, 20.996741], [52.179314, 20.997013], [52.179165, 20.997059], [52.178998, 20.996953], [52.178831, 20.996832], [52.178608, 20.996741], [52.178441, 20.99671], [52.178273, 20.996589], [52.178153, 20.996407], [52.178218, 20.996134], [52.178227, 20.99574], [52.178301, 20.995528], [52.178273, 20.995407], [52.178106, 20.995286], [52.17792, 20.995165], [52.177809, 20.995134], [52.177772, 20.995286], [52.177716, 20.995699]] as [number, number][],
  },
  vatRate: 8,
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

const DAY_NAMES = {
  pl: { long: ["Niedziela", "Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota"], short: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"] },
  en: { long: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] },
};
const hoursText = (d: number, l: "pl" | "en") => (HOURS[d] ? `${HOURS[d]!.open}–${HOURS[d]!.close}` : l === "pl" ? "zamknięte" : "closed");
/** Godziny otwarcia dzień po dniu, od poniedziałku. */
export const hoursByDay = (l: "pl" | "en") => [1, 2, 3, 4, 5, 6, 0].map((d) => ({ d, day: DAY_NAMES[l].long[d], hours: hoursText(d, l) }));
/** Godziny otwarcia zgrupowane (Pn–Cz 15:00–22:00 …) do stopki. */
export function hoursGrouped(l: "pl" | "en") {
  const out: { days: string; hours: string }[] = [];
  let run: number[] = [];
  const order = [1, 2, 3, 4, 5, 6, 0];
  order.forEach((d, i) => {
    run.push(d);
    const next = order[i + 1];
    if (next === undefined || hoursText(next, l) !== hoursText(d, l)) {
      const a = DAY_NAMES[l].short[run[0]], b = DAY_NAMES[l].short[run[run.length - 1]];
      out.push({ days: run.length > 1 ? `${a}–${b}` : a, hours: hoursText(d, l) });
      run = [];
    }
  });
  return out;
}

export const BOOKING = {
  durations: [15, 30, 60, 90, 120] as const,
  slotStepMin: 15, // sesje startują co 15 min
  alignMin: 5, // start może też wypaść zaraz po przerwie poprzedniej jazdy (np. 12:15 + 5 min = 12:20)
  bufferMin: 15, // najdłuższa przerwa po sesji (90/120 min); krótsze jazdy mają krótszą, patrz bufferAfter()
  minLeadMin: 60, // najpóźniej godzinę przed
  maxDaysAhead: 14, // maks. 2 tygodnie do przodu (regulamin § 5 ust. 2)
  firstDay: "2026-12-11", // online nie da się zarezerwować wcześniej (otwarcie publiczne); obsługa w panelu może
  holdMin: 10, // tyle czasu slot czeka na płatność
  payLinkHours: 24, // rezerwacja przez telefon: tyle czasu klient ma na zapłatę linkiem z SMS-a (maks. 24 h)
  freeCancelHours: 3, // regulamin § 8: co najmniej 3 h przed: odwołanie i zwrot 100%
  rescheduleHours: 0, // później: zmiana terminu aż do startu sesji (bez limitu zmian)
  arriveEarlyMin: 15, // prosimy być w salonie 15 min przed startem
};

/** Przerwa po jeździe (klient 9.12.2026): 15 min -> 5 min, 30/60 min -> 10 min, 90/120 min -> 15 min.
 *  To samo liczy ograniczenie booking_no_overlap w bazie (migracja 0010). */
export function bufferAfter(durationMin: number) {
  if (durationMin <= 15) return 5;
  if (durationMin <= 60) return 10;
  return 15;
}

export type PriceGroup = "STANDARD" | "PREMIUM" | "GT3" | "MOTION5" | "MOTION6";
export type Duration = (typeof BOOKING.durations)[number];

// Cennik od klienta („Godziny otwarcia i cennik salonu”, 7.12.2026). Kwoty brutto w PLN za jedno stanowisko.
// Grupa GT3 = stanowisko „Formuła 1” (id zostaje "gt3", bo tak jest w bazie). PREMIUM = Nissan 370Z.
export const GLOVES_PRICE = 5;
export const PRICES: Record<PriceGroup, Record<Duration, number>> = {
  STANDARD: { 15: 69, 30: 119, 60: 189, 90: 269, 120: 329 },
  PREMIUM: { 15: 79, 30: 129, 60: 219, 90: 319, 120: 399 },
  GT3: { 15: 49, 30: 69, 60: 119, 90: 169, 120: 199 },
  MOTION5: { 15: 79, 30: 129, 60: 219, 90: 319, 120: 399 },
  MOTION6: { 15: 99, 30: 159, 60: 279, 90: 399, 120: 499 },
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
  { id: "bmw-m4", name: "BMW M4 F82", body: { pl: "Zasiądź w prawdziwym wnętrzu M4 F82. Prawo jazdy nie jest wymagane.", en: "Take a seat in a real M4 F82 interior. No driving licence needed." }, priceGroup: "STANDARD", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/sesja/s07929.webp", plan: { x: 13, y: 26, r: -8 } },
  { id: "bmw-e46", name: "BMW E46", body: { pl: "Zasiądź za kierownicą E46 i uważaj, aby nie pocałować barierki.", en: "Get behind the wheel of the E46 and try not to kiss the barrier." }, priceGroup: "STANDARD", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/sesja/s08139.webp", plan: { x: 18, y: 64, r: -4 } },
  { id: "dof5-a", name: "Motion 5DOF #1", body: { pl: "Platforma ruchu 5DOF: czujesz każdy krawężnik", en: "5DOF motion platform: feel every kerb" }, priceGroup: "MOTION5", status: "ACTIVE", dof: 5, modes: ["race"], photo: "/img/sesja/s07618.webp", plan: { x: 37, y: 22, r: 0 } },
  { id: "dof5-b", name: "Motion 5DOF #2", body: { pl: "Druga platforma 5DOF: ścigaj się z kumplem obok", en: "Second 5DOF rig: race your mate side by side" }, priceGroup: "MOTION5", status: "ACTIVE", dof: 5, modes: ["drift", "race"], photo: "/img/sesja/s07713.webp", plan: { x: 62, y: 22, r: 0 } },
  { id: "dof6", name: "Motion 6DOF", body: { pl: "Poczuj każdą nierówność na drodze. Najmocniejsze stanowisko w salonie.", en: "Feel every bump in the road. The strongest rig in the venue." }, priceGroup: "MOTION6", status: "ACTIVE", dof: 6, modes: ["drift", "race"], photo: "/img/sesja/s07094.webp", plan: { x: 87, y: 26, r: 8 } },
  { id: "gt3", name: "Formuła 1", body: { pl: "Pozycja ciasna i leżąca. Jesteś w stanie pobić Verstappena?", en: "Tight, lying-down position. Can you beat Verstappen?" }, priceGroup: "GT3", status: "ACTIVE", dof: null, modes: ["race"], photo: "/img/sesja/s07797.webp", plan: { x: 50, y: 62, r: 0 } },
  { id: "nissan-370z", name: "Nissan 370Z", body: { pl: "Zasiądź w jedynym w Polsce symulatorze z całego auta. Nie zapomnij zabrać ze sobą pasażera.", en: "Sit in the only simulator in Poland built from a whole car. Don't forget to bring a passenger." }, priceGroup: "PREMIUM", status: "ACTIVE", dof: null, modes: ["drift", "race"], photo: "/img/sesja/s08334.webp", plan: { x: 82, y: 64, r: 4 } },
];

export const simById = (id: string) => SIMULATORS.find((s) => s.id === id);
export const priceFor = (group: PriceGroup, d: Duration) => PRICES[group][d];

// Rabaty grupowe (klient 9.12.2026): kilka stanowisk na tę samą godzinę w jednej rezerwacji.
// −10%: 2+ stanowiska na krótką jazdę (do 45 min, czyli 15 i 30 min). −20%: 3+ stanowiska na minimum 1 h.
// Cały salon = wszystkie aktywne stanowiska naraz, −25%, tylko telefonicznie. Rabat nie łączy się z kodem: liczy się większy.
export const GROUP_DISCOUNTS = [
  { min: 2, percent: 10, maxMin: 45, minMin: 0, pl: "2+ stanowiska, jazda do 45 min", en: "2+ rigs, up to 45 min" },
  { min: 3, percent: 20, maxMin: Infinity, minMin: 60, pl: "3+ stanowiska, minimum 1 h", en: "3+ rigs, at least 1 h" },
] as const;
export const WHOLE_SALON_PERCENT = 25;
export const activeSims = () => SIMULATORS.filter((s) => s.status === "ACTIVE");
/** Promocja na otwarcie: wszystkie jazdy w te dni −20% (kub 9.12). Z rabatem grupowym/kodem się nie sumuje: liczy się większy. */
export const OPENING_PROMO = { from: "2026-12-11", to: "2026-12-13", percent: 20 };
export function promoPercent(day?: string | null) {
  return day && day >= OPENING_PROMO.from && day <= OPENING_PROMO.to ? OPENING_PROMO.percent : 0;
}

export function groupPercent(count: number, durationMin: number) {
  if (count >= 2 && count >= activeSims().length) return WHOLE_SALON_PERCENT;
  return GROUP_DISCOUNTS.reduce((p, t) => (count >= t.min && durationMin <= t.maxMin && durationMin >= t.minMin && t.percent > p ? t.percent : p), 0 as number);
}

/** Vouchery podarunkowe (kub 14.12.2026). */
export const VOUCHER = {
  validMonths: 12,
  salonFee: 1000, // grosze: dopłata za zakup vouchera na miejscu w salonie
  amounts: [100, 200, 300, 500], // zł, szybki wybór przy voucherze kwotowym
  minAmount: 50,
  maxAmount: 3000,
  messageMax: 200,
};
