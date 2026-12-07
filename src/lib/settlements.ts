import type { Booking, Sale } from "@prisma/client";
import { SITE, simById } from "@/config/site";
import { prisma } from "./db";
import { netOf } from "./pricing";
import { warsaw, zoned } from "./time";

// Rozliczenie = wszystkie pieniądze z okresu: opłacone rezerwacje (wg daty zapłaty), zwroty (wg daty odwołania)
// i sprzedaż w salonie. Okres zaczyna się tam, gdzie skończyło się poprzednie rozliczenie, więc nic nie ginie i nic się nie dubluje.

/** Początek pierwszego rozliczenia: 1 grudnia 2026 (start sprzedaży). */
const FIRST_FROM = new Date("2026-12-01T00:00:00+01:00");

const METHOD: Record<string, string> = { blik: "BLIK", card: "Karta", gpay: "Google Pay", apay: "Apple Pay", ONSITE: "Na miejscu", TEST: "Test" };

export type SettlementTotals = {
  bookings: number;
  bookingsGross: number;
  adjustGross: number;
  refundsGross: number;
  salesGross: number;
  totalGross: number;
  net: number;
  vat: number;
  invoicedGross: number; // z fakturą na firmę
  privateGross: number; // osoby prywatne (bez faktury)
  invoices: { number: string; company: string; nip: string; gross: number }[];
  byMethod: { method: string; count: number; gross: number }[];
  bySim: { sim: string; count: number; gross: number }[];
};

export async function settlementData(from: Date, to: Date) {
  const paid = await prisma.booking.findMany({ where: { paidAt: { gte: from, lt: to } }, orderBy: { paidAt: "asc" } });
  const refunds = await prisma.booking.findMany({ where: { refundAmount: { gt: 0 }, cancelledAt: { gte: from, lt: to } }, orderBy: { cancelledAt: "asc" } });
  // Dopłaty/upusty z recepcji liczymy w dniu przyjścia gościa.
  const adjusted = await prisma.booking.findMany({ where: { priceAdjust: { not: 0 }, checkedInAt: { gte: from, lt: to }, status: { notIn: ["CANCELLED", "REFUNDED"] } } });
  const sales = await prisma.sale.findMany({ where: { createdAt: { gte: from, lt: to } }, orderBy: { createdAt: "asc" } });
  return { paid, refunds, adjusted, sales, totals: totalsOf(paid, refunds, adjusted, sales) };
}

function totalsOf(paid: Booking[], refunds: Booking[], adjusted: Booking[], sales: Sale[]): SettlementTotals {
  const bookingsGross = paid.reduce((s, b) => s + b.priceGross, 0);
  const adjustGross = adjusted.reduce((s, b) => s + b.priceAdjust, 0);
  const refundsGross = refunds.reduce((s, b) => s + b.refundAmount, 0);
  const salesGross = sales.reduce((s, x) => s + x.amount, 0);
  const totalGross = bookingsGross + adjustGross - refundsGross + salesGross;
  const { net, vat } = netOf(totalGross, SITE.vatRate);
  const inv = new Map<string, { number: string; company: string; nip: string; gross: number }>();
  for (const b of paid.filter((x) => x.invoiceNumber)) {
    const buyer = (b.invoiceBuyer ?? {}) as { company?: string; nip?: string };
    const v = inv.get(b.invoiceNumber!) ?? { number: b.invoiceNumber!, company: buyer.company ?? "", nip: buyer.nip ?? "", gross: 0 };
    v.gross += b.priceGross;
    inv.set(b.invoiceNumber!, v);
  }
  const invoicedGross = [...inv.values()].reduce((s, x) => s + x.gross, 0);
  const group = <T,>(items: T[], key: (x: T) => string, gross: (x: T) => number) => {
    const m = new Map<string, { count: number; gross: number }>();
    for (const x of items) {
      const v = m.get(key(x)) ?? { count: 0, gross: 0 };
      v.count++;
      v.gross += gross(x);
      m.set(key(x), v);
    }
    return [...m.entries()].map(([k, v]) => ({ k, ...v })).sort((a, b) => b.gross - a.gross);
  };
  const byMethod = [
    ...group(paid, (b) => (b.paymentProvider === "onsite" ? "Na miejscu" : METHOD[b.paymentMethod ?? ""] ?? b.paymentMethod ?? "Tpay"), (b) => b.priceGross),
    ...group(sales, (s) => `Sklep: ${s.method === "CASH" ? "gotówka" : s.method === "CARD" ? "karta" : s.method}`, (s) => s.amount),
  ].map(({ k, count, gross }) => ({ method: k, count, gross }));
  const bySim = group(paid, (b) => simById(b.simulatorId)?.name ?? b.simulatorId, (b) => b.priceGross).map(({ k, count, gross }) => ({ sim: k, count, gross }));
  return {
    bookings: paid.length,
    bookingsGross,
    adjustGross,
    refundsGross,
    salesGross,
    totalGross,
    net,
    vat,
    invoicedGross,
    privateGross: totalGross - invoicedGross,
    invoices: [...inv.values()],
    byMethod,
    bySim,
  };
}

/** Gdzie zaczyna się następne rozliczenie. */
export async function nextFrom() {
  const last = await prisma.settlement.findFirst({ orderBy: { to: "desc" } });
  return last?.to ?? FIRST_FROM;
}

/** Zamyka okres od poprzedniego rozliczenia do `to`. Zwraca null, gdy nie ma czego rozliczać (pusty okres). */
export async function createSettlement(to: Date, opts: { auto: boolean; by?: string }) {
  const from = await nextFrom();
  if (to.getTime() <= from.getTime() + 60_000) return null;
  const { totals } = await settlementData(from, to);
  const y = zoned(new Date(to.getTime() - 1)).y; // rok ostatniego dnia okresu (grudzień rozliczony 1 stycznia to R/2026/…)
  const count = await prisma.settlement.count({ where: { number: { startsWith: `R/${y}/` } } });
  return prisma.settlement.create({
    data: { number: `R/${y}/${String(count + 1).padStart(3, "0")}`, from, to, auto: opts.auto, createdBy: opts.by ?? null, totals },
  });
}

/** Początek bieżącego miesiąca w Warszawie (koniec automatycznego rozliczenia 1. dnia). */
export function monthStartWarsaw(d = new Date()) {
  const z = zoned(d);
  return warsaw(`${z.y}-${String(z.m).padStart(2, "0")}-01`, "00:00");
}

export const METHOD_LABEL = METHOD;
