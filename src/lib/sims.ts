import { unstable_cache } from "next/cache";
import { SIMULATORS, type SimDef } from "@/config/site";
import { prisma } from "./db";

// Stanowiska wyłączone na serwis w panelu. Cennik i opisy są w src/config/site.ts,
// a tu tylko to, co obsługa zmienia na bieżąco.
// from = null: serwis od teraz; from ustawione: zaplanowane wyłączenie (SimBlock) od-do.
export type Service = { id: string; note: string | null; from: Date | null; until: Date | null; by: string | null };

export const SIMS_TAG = "sims";

const load = unstable_cache(
  async () => {
    const rows = await prisma.simulator.findMany({
      where: { status: "OUT_OF_SERVICE" },
      select: { id: true, serviceNote: true, serviceUntil: true, serviceBy: true },
    });
    const blocks = await prisma.simBlock.findMany({ where: { end: { gt: new Date() } } });
    return [
      ...rows.map((r) => ({ id: r.id, note: r.serviceNote, from: null as string | null, until: r.serviceUntil?.toISOString() ?? null, by: r.serviceBy })),
      ...blocks.map((b) => ({ id: b.simulatorId, note: b.note, from: b.start.toISOString() as string | null, until: b.end.toISOString() as string | null, by: b.createdBy })),
    ];
  },
  ["sims-service"],
  { tags: [SIMS_TAG], revalidate: 30 },
);

/** Serwisy, które jeszcze trwają (te z minioną datą „do” same się kończą). */
export async function services(now = new Date()): Promise<Service[]> {
  const rows = await load();
  return rows
    .map((r) => ({ ...r, from: r.from ? new Date(r.from) : null, until: r.until ? new Date(r.until) : null }))
    .filter((r) => !r.until || r.until > now);
}

/** Czy jazda start–end nachodzi na serwis albo zaplanowane wyłączenie stanowiska. */
export function serviceBlocks(list: Service[], simulatorId: string, start: Date, end: Date = start) {
  return list.some((s) => s.id === simulatorId && (!s.from || end > s.from) && (!s.until || start < s.until));
}

/** Stanowiska z konfiguracji ze statusem serwisu z bazy. */
export async function liveSims(now = new Date()): Promise<SimDef[]> {
  const list = await services(now);
  return SIMULATORS.map((s) => (s.status === "ACTIVE" && list.some((x) => x.id === s.id && (!x.from || x.from <= now)) ? { ...s, status: "OUT_OF_SERVICE" as const } : s));
}

/** Opłacone i czekające na płatność jazdy, które wypadają w czasie serwisu. Obsługa musi je przenieść albo odwołać. */
export async function affectedBookings(simulatorId: string, until: Date | null, now = new Date(), from: Date | null = null) {
  return prisma.booking.findMany({
    where: {
      simulatorId,
      start: { gte: new Date(now.getTime() - 60 * 60_000), ...(until ? { lt: until } : {}) },
      end: { gt: from && from > now ? from : now },
      OR: [{ status: "PAID" }, { status: "PENDING", holdExpiresAt: { gt: now } }],
    },
    orderBy: { start: "asc" },
    select: { id: true, code: true, name: true, phone: true, start: true, durationMin: true, status: true },
  });
}

/** Dane do przełącznika serwisu w panelu: każde działające stanowisko, jego serwis i jazdy do przeniesienia. */
export async function serviceBoard(now = new Date()) {
  const list = await prisma.simulator.findMany({
    where: { status: "OUT_OF_SERVICE" },
    select: { id: true, serviceNote: true, serviceUntil: true, serviceBy: true },
  });
  const live = list.filter((s) => !s.serviceUntil || s.serviceUntil > now);
  return Promise.all(
    SIMULATORS.filter((s) => s.status === "ACTIVE").map(async (s) => {
      const sv = live.find((x) => x.id === s.id);
      return {
        id: s.id,
        name: s.name,
        service: sv ? { note: sv.serviceNote, until: sv.serviceUntil?.toISOString() ?? null, by: sv.serviceBy } : null,
        affected: sv ? (await affectedBookings(s.id, sv.serviceUntil, now)).map((b) => ({ ...b, start: b.start.toISOString() })) : [],
      };
    }),
  );
}
export type ServiceRow = Awaited<ReturnType<typeof serviceBoard>>[number];

/** Zaplanowane wyłączenia (eventy) z listą klientów, których trzeba przenieść. */
export async function blockBoard(now = new Date()) {
  const rows = await prisma.simBlock.findMany({ where: { end: { gt: now } }, orderBy: { start: "asc" } });
  return Promise.all(
    rows.map(async (b) => ({
      id: b.id,
      simulatorId: b.simulatorId,
      name: SIMULATORS.find((s) => s.id === b.simulatorId)?.name ?? b.simulatorId,
      start: b.start.toISOString(),
      end: b.end.toISOString(),
      note: b.note,
      by: b.createdBy,
      affected: (await affectedBookings(b.simulatorId, b.end, now, b.start)).map((x) => ({ ...x, start: x.start.toISOString() })),
    })),
  );
}
export type BlockRow = Awaited<ReturnType<typeof blockBoard>>[number];
