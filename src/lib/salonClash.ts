import { blockingWhere, zonedDate } from "./availability";
import { ruleHits, type Rule } from "./closures";
import { prisma } from "./db";
import { HOURS } from "@/config/site";
import { addDays, dowOf, warsaw } from "./time";

export type Clash = { id: string; code: string; name: string; phone: string; email: string; start: string; end: string; status: string; price: number; ruleId: string };

/** Czy jazda [s, e) w dniu date wpada w czas zamknięty przez regułę. */
function blockedBy(r: Rule, date: string, s: Date, e: Date) {
  if (!ruleHits(r, date)) return false;
  if (r.kind === "CLOSED") return true;
  if (r.kind === "BREAK") return !!r.open && !!r.close && s < warsaw(date, r.close) && e > warsaw(date, r.open);
  const base = HOURS[dowOf(date)];
  const open = r.open ?? base?.open;
  const close = r.close ?? base?.close;
  if (!open || !close) return true;
  return s < warsaw(date, open) || e > warsaw(date, close);
}

/** Opłacone i trzymane rezerwacje, które kolidują z regułami z panelu (od teraz). */
export async function salonClashes(list: Rule[], now = new Date()): Promise<Clash[]> {
  if (!list.length) return [];
  const from = list.reduce((m, r) => (r.dateFrom < m ? r.dateFrom : m), list[0].dateFrom);
  const to = list.reduce((m, r) => (r.dateTo > m ? r.dateTo : m), list[0].dateTo);
  const rows = await prisma.booking.findMany({
    where: { AND: [blockingWhere(now), { end: { gt: now } }, { start: { gte: warsaw(from, "00:00"), lt: warsaw(addDays(to, 1), "06:00") } }] },
    orderBy: { start: "asc" },
  });
  const out: Clash[] = [];
  for (const b of rows) {
    const { dateStr } = zonedDate(b.start);
    const r = list.find((x) => blockedBy(x, dateStr, b.start, b.end));
    if (r) out.push({ id: b.id, code: b.code, name: b.name, phone: b.phone, email: b.email.endsWith(".invalid") ? "" : b.email, start: b.start.toISOString(), end: b.end.toISOString(), status: b.status, price: b.priceGross, ruleId: r.id });
  }
  return out;
}
