import { SIMULATORS } from "@/config/site";

// Zdjęcia z sesji (public/img/sesja/s<numer>.webp) przypisane do stanowisk; pierwsze leży na wierzchu stosu.
export const CARS = ["bmw-m4", "bmw-e46", "nissan-370z"];
export const STACKS: Record<string, string[]> = {
  dof6: ["07094", "07219", "07316", "07239", "07352"],
  "dof5-a": ["07618", "07713", "07658", "07644", "07690", "07746"],
  "dof5-b": ["07695", "07719", "07663", "07690", "07758", "07644"],
  gt3: ["07861", "07788", "07848", "07763", "07797"],
  "bmw-m4": ["07940", "08054", "07889", "07916", "07903", "07880", "08064"],
  "bmw-e46": ["08071", "08244", "08139", "08092", "08237"],
  "nissan-370z": ["08417", "08359", "08428", "08424", "08399", "08286", "08334"],
};

export const stackPhotos = (id: string) => (STACKS[id] ?? []).map((p) => `/img/sesja/s${p}.webp`);

/** Kolejność i numeracja stanowisk jak w „Nasze symulatory”: najpierw auta, potem platformy ruchu. */
export const RIG_ORDER = [...SIMULATORS.filter((s) => CARS.includes(s.id)), ...SIMULATORS.filter((s) => !CARS.includes(s.id))];
export const rigNo = (id: string) => RIG_ORDER.findIndex((s) => s.id === id) + 1;
