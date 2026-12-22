import { Prisma } from "@prisma/client";
import { BOOKING, HOURS, SIMULATORS, bufferAfter } from "@/config/site";
import { prisma } from "./db";
import { dayPlans, liveWindow } from "./closures";
import { serviceBlocks, services } from "./sims";
import { addDays, dowOf, MIN, todayWarsaw, warsaw, zoned } from "./time";

type Tx = Prisma.TransactionClient | typeof prisma;

/** Rezerwacje, które zajmują stanowisko w danym przedziale. */
export function blockingWhere(now = new Date()): Prisma.BookingWhereInput {
  return {
    OR: [
      { status: { in: ["PAID", "COMPLETED", "NO_SHOW"] } },
      { status: "PENDING", holdExpiresAt: { gt: now } },
    ],
  };
}

export function dayWindow(dateStr: string) {
  const h = HOURS[dowOf(dateStr)];
  if (!h) return null;
  return { open: warsaw(dateStr, h.open), close: warsaw(dateStr, h.close) };
}

export function bookableDates() {
  const today = todayWarsaw();
  const out: { date: string; open: boolean }[] = [];
  for (let i = 0; i <= BOOKING.maxDaysAhead; i++) {
    const date = addDays(today, i);
    out.push({ date, open: !!HOURS[dowOf(date)] && date >= BOOKING.firstDay });
  }
  return out;
}

/** Jak bookableDates, ale z regułami z panelu (Zamknięcie salonu): zamknięte dni i inne godziny. */
export async function bookableDatesLive() {
  const list = bookableDates();
  const plans = await dayPlans(list[0].date, list[list.length - 1].date);
  return list.map((d) => {
    const p = plans.get(d.date);
    if (!p) return d;
    if (p.ruleClosed || p.closed) return { ...d, open: false, closed: true };
    if (!p.changed) return d;
    const short = (t: string) => t.replace(/:00$/, "");
    const moved = p.open !== p.base?.open || p.close !== p.base?.close;
    return { ...d, hours: moved ? `${p.open}–${p.close}` : `przerwa ${p.breaks.map((b) => `${short(b.from)}–${short(b.to)}`).join(", ")}` };
  });
}

export function isDateBookable(dateStr: string) {
  return bookableDates().some((d) => d.date === dateStr && d.open);
}

export type DayAvailability = {
  date: string;
  duration: number;
  slots: { start: string; free: string[] }[]; // start ISO + lista wolnych stanowisk
};

export async function dayAvailability(dateStr: string, duration: number, now = new Date()): Promise<DayAvailability> {
  const win = await liveWindow(dateStr);
  const result: DayAvailability = { date: dateStr, duration, slots: [] };
  if (!win || !isDateBookable(dateStr)) return result;

  const active = SIMULATORS.filter((s) => s.status === "ACTIVE").map((s) => s.id);
  const service = await services(now);
  const pad = BOOKING.bufferMin * MIN;
  const existing = await prisma.booking.findMany({
    where: {
      AND: [blockingWhere(now), { simulatorId: { in: active } }, { start: { lt: new Date(win.close.getTime() + pad) } }, { end: { gt: new Date(win.open.getTime() - pad) } }],
    },
    select: { simulatorId: true, start: true, end: true },
  });

  const earliest = now.getTime() + BOOKING.minLeadMin * MIN;
  // Godziny startu: siatka co 15 min + moment zaraz po przerwie każdej istniejącej jazdy (przerwa 5/10/15 min),
  // żeby krótsza przerwa naprawdę dawała wcześniejszy start, a nie czekała do kolejnego kwadransa.
  const starts = new Set<number>();
  for (let t = win.open.getTime(); t + duration * MIN <= win.close.getTime(); t += BOOKING.slotStepMin * MIN) starts.add(t);
  for (const b of existing) {
    const t = b.end.getTime() + bufferAfter((b.end.getTime() - b.start.getTime()) / MIN) * MIN;
    if (t > win.open.getTime() && t + duration * MIN <= win.close.getTime() && (t - win.open.getTime()) % (BOOKING.alignMin * MIN) === 0) starts.add(t);
  }
  // Po przerwie w ciągu dnia (panel → Zamknięcie salonu) pierwsza jazda może ruszyć od razu.
  for (const br of win.breaks) {
    const t = br.end.getTime();
    if (t > win.open.getTime() && t + duration * MIN <= win.close.getTime() && (t - win.open.getTime()) % (BOOKING.alignMin * MIN) === 0) starts.add(t);
  }
  for (const t of [...starts].sort((a, b) => a - b)) {
    if (t < earliest) continue;
    const s = t;
    const e = t + duration * MIN;
    if (win.breaks.some((br) => s < br.end.getTime() && e > br.start.getTime())) continue;
    const own = bufferAfter(duration) * MIN;
    const free = active.filter(
      (sim) => !serviceBlocks(service, sim, new Date(s), new Date(e)) && !existing.some((b) => b.simulatorId === sim && clashes(b.start.getTime(), b.end.getTime(), s, e, own)),
    );
    if (free.length) result.slots.push({ start: new Date(s).toISOString(), free });
  }
  return result;
}

/** Czy istniejąca jazda [bs, be) koliduje z nową [s, e), licząc przerwy po obu (zależne od długości jazdy). */
function clashes(bs: number, be: number, s: number, e: number, ownPad: number) {
  return bs < e + ownPad && be + bufferAfter((be - bs) / MIN) * MIN > s;
}

export async function isFree(tx: Tx, simulatorId: string, start: Date, end: Date, excludeId?: string, now = new Date()) {
  const pad = BOOKING.bufferMin * MIN;
  const own = bufferAfter((end.getTime() - start.getTime()) / MIN) * MIN;
  const near = await tx.booking.findMany({
    where: {
      AND: [
        blockingWhere(now),
        { simulatorId },
        { start: { lt: new Date(end.getTime() + pad) } },
        { end: { gt: new Date(start.getTime() - pad) } },
        excludeId ? { id: { not: excludeId } } : {},
      ],
    },
    select: { start: true, end: true },
  });
  return !near.some((b) => clashes(b.start.getTime(), b.end.getTime(), start.getTime(), end.getTime(), own));
}

/** Czy start mieści się w godzinach otwarcia (z regułami z panelu) i regułach wyprzedzenia.
 *  Obsługa (ignoreLead) może dodać jazdę także w zamknięty dzień albo w przerwie: liczą się wtedy zwykłe godziny. */
export async function validStart(start: Date, duration: number, now = new Date(), ignoreLead = false) {
  if (!BOOKING.durations.includes(duration as never)) return false;
  if (!ignoreLead && start.getTime() < now.getTime() + BOOKING.minLeadMin * MIN) return false;
  const { dateStr } = zonedDate(start);
  const live = await liveWindow(dateStr);
  const base = dayWindow(dateStr);
  const win = live ?? (ignoreLead ? base : null);
  if (!win) return false;
  const e = start.getTime() + duration * MIN;
  const inside = (w: { open: Date; close: Date } | null) => !!w && start >= w.open && e <= w.close.getTime() && (start.getTime() - w.open.getTime()) % (BOOKING.alignMin * MIN) === 0;
  if (ignoreLead) return inside(win) || inside(base);
  if (!inside(win)) return false;
  if (live?.breaks.some((br) => start < br.end && e > br.start.getTime())) return false;
  return isDateBookable(dateStr);
}

export function zonedDate(d: Date) {
  // sesja zaczynająca się po północy (np. 00:00 przy zamknięciu 24:00) należy do poprzedniego dnia otwarcia
  const z = zoned(d);
  if (z.hh < 6) return { dateStr: addDays(z.dateStr, -1) };
  return { dateStr: z.dateStr };
}
