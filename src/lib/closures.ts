import { unstable_cache, revalidateTag } from "next/cache";
import { HOURS } from "@/config/site";
import { prisma } from "./db";
import { addDays, dowOf, todayWarsaw, warsaw } from "./time";

// Panel → Zamknięcie salonu: reguły na konkretne dni (zamknięte, inne godziny, przerwa w ciągu dnia),
// także powtarzalne (wybrane dni tygodnia w zakresie dat) i z komunikatem dla klientów.

export type RuleKind = "CLOSED" | "HOURS" | "BREAK";
export type Rule = {
  id: string;
  kind: RuleKind;
  dateFrom: string;
  dateTo: string;
  weekdays: number[];
  open: string | null;
  close: string | null;
  note: string | null;
  message: string | null;
  messageDays: number;
  createdAt: string;
};
export type DayPlan = {
  date: string;
  closed: boolean; // cały dzień (reguła albo zwykły dzień zamknięty)
  ruleClosed: boolean; // zamknięty regułą z panelu
  open: string | null;
  close: string | null;
  base: { open: string; close: string } | null; // zwykłe godziny z konfiguracji
  changed: boolean; // inne godziny niż zwykle albo przerwa
  breaks: { from: string; to: string; note: string | null }[];
  notes: string[];
};

export const SALON_TAG = "salon-rules";

const load = unstable_cache(
  async () => {
    const rows = await prisma.salonRule.findMany({ where: { dateTo: { gte: addDays(todayWarsaw(), -40) } }, orderBy: { createdAt: "asc" } });
    return rows.map((r) => ({ ...r, kind: r.kind as RuleKind, createdAt: r.createdAt.toISOString() }));
  },
  ["salon-rules"],
  { tags: [SALON_TAG], revalidate: 60 },
);

export function salonChanged() {
  try {
    revalidateTag(SALON_TAG);
  } catch {}
}

export async function rules(): Promise<Rule[]> {
  return load();
}

export function ruleHits(r: Rule, date: string) {
  return date >= r.dateFrom && date <= r.dateTo && (r.weekdays.length === 0 || r.weekdays.includes(dowOf(date)));
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Plan dnia: zwykłe godziny + reguły z panelu (zamknięcie wygrywa, późniejsza reguła godzin nadpisuje wcześniejszą). */
export function planFor(date: string, list: Rule[]): DayPlan {
  const base = HOURS[dowOf(date)] ?? null;
  const hit = list.filter((r) => ruleHits(r, date));
  let open = base?.open ?? null;
  let close = base?.close ?? null;
  const notes: string[] = [];
  let ruleClosed = false;
  const breaks: DayPlan["breaks"] = [];
  for (const r of hit) {
    if (r.note) notes.push(r.note);
    if (r.kind === "CLOSED") ruleClosed = true;
    if (r.kind === "HOURS") {
      if (r.open) open = r.open;
      if (r.close) close = r.close;
      if (!base && (!r.open || !r.close)) {
        open = r.open ?? open ?? "11:00";
        close = r.close ?? close ?? "22:00";
      }
    }
    if (r.kind === "BREAK" && r.open && r.close) breaks.push({ from: r.open, to: r.close, note: r.note });
  }
  const valid = !!open && !!close && toMin(close) > toMin(open);
  const closed = ruleClosed || !valid;
  return {
    date,
    closed,
    ruleClosed,
    open: closed ? null : open,
    close: closed ? null : close,
    base,
    changed: !closed && (open !== base?.open || close !== base?.close || breaks.length > 0),
    breaks: closed ? [] : breaks.sort((a, b) => a.from.localeCompare(b.from)),
    notes: [...new Set(notes)],
  };
}

export async function dayPlan(date: string) {
  return planFor(date, await rules());
}

export async function dayPlans(from: string, to: string) {
  const list = await rules();
  const out = new Map<string, DayPlan>();
  for (let d = from; d <= to && out.size < 800; d = addDays(d, 1)) out.set(d, planFor(d, list));
  return out;
}

/** Godziny otwarcia danego dnia jako daty + przerwy. null = zamknięte. */
export async function liveWindow(date: string) {
  const p = await dayPlan(date);
  if (p.closed || !p.open || !p.close) return null;
  return {
    open: warsaw(date, p.open),
    close: warsaw(date, p.close),
    breaks: p.breaks.map((b) => ({ start: warsaw(date, b.from), end: warsaw(date, b.to), note: b.note })),
  };
}

/** Zamknięte regułą dni (YYYY-MM-DD → powód) w przedziale [from, to]. */
export async function closedDays(from: string, to: string) {
  const out = new Map<string, string>();
  for (const [d, p] of await dayPlans(from, to)) if (p.ruleClosed) out.set(d, p.notes.join(", "));
  return out;
}

export async function isClosedDay(date: string) {
  return (await dayPlan(date)).ruleClosed;
}

/** Komunikaty dla klientów, które mają się teraz wyświetlać (od messageDays dni przed do końca reguły). */
export async function publicMessages(today = todayWarsaw()) {
  const list = await rules();
  return [...new Set(list.filter((r) => r.message && r.dateTo >= today && addDays(r.dateFrom, -r.messageDays) <= today).map((r) => r.message!.trim()))].filter(Boolean);
}

/** Polskie dni wolne od pracy w danym roku (do szablonu w panelu). */
export function polishHolidays(year: number) {
  // Wielkanoc: algorytm Meeusa/Jonesa/Butchera
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const y = (md: string) => `${year}-${md}`;
  return [
    { date: y("01-01"), name: "Nowy Rok" },
    { date: y("01-06"), name: "Trzech Króli" },
    { date: easter, name: "Wielkanoc" },
    { date: addDays(easter, 1), name: "Poniedziałek Wielkanocny" },
    { date: y("05-01"), name: "Święto Pracy" },
    { date: y("05-03"), name: "Święto Konstytucji 3 Maja" },
    { date: addDays(easter, 49), name: "Zielone Świątki" },
    { date: addDays(easter, 60), name: "Boże Ciało" },
    { date: y("08-15"), name: "Wniebowzięcie NMP" },
    { date: y("11-01"), name: "Wszystkich Świętych" },
    { date: y("11-11"), name: "Święto Niepodległości" },
    { date: y("12-24"), name: "Wigilia" },
    { date: y("12-25"), name: "Boże Narodzenie" },
    { date: y("12-26"), name: "Drugi dzień świąt" },
  ].sort((p, q) => p.date.localeCompare(q.date));
}
