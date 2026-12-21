import { prisma } from "./db";

/** Zamknięte dni (YYYY-MM-DD) w przedziale [from, to]. */
export async function closedDays(from: string, to: string) {
  const rows = await prisma.closedDay.findMany({ where: { date: { gte: from, lte: to } }, orderBy: { date: "asc" } });
  return new Map(rows.map((r) => [r.date, r.note ?? ""]));
}

export async function isClosedDay(date: string) {
  return !!(await prisma.closedDay.findUnique({ where: { date } }));
}
