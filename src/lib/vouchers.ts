import { randomInt } from "node:crypto";
import type { Booking, Prisma, Voucher } from "@prisma/client";
import { priceFor, simById, VOUCHER, type Duration } from "@/config/site";
import { alarm } from "./alarm";
import { prisma } from "./db";
import { sendEmail } from "./notify";
import { issueVoucherDoc } from "./invoices";
import { gr } from "./pricing";
import { paymentsLive, testPayAllowed, tpay, type PayMethod } from "./payments";
import { appUrl, voucherEmail } from "./templates";
import { voucherPdf } from "./voucherPdf";

// Vouchery: zakup (strona albo salon), PDF, mail i wykorzystanie przy rezerwacji.

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // bez 0/O i 1/I
const part = (n: number) => Array.from({ length: n }, () => ALPHA[randomInt(ALPHA.length)]).join("");
export const voucherCode = () => `2R-${part(4)}-${part(4)}`;
/** Klient może wpisać kod bez myślników i małymi literami. */
export const cleanVoucher = (s: string) => {
  const c = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^2R[A-Z0-9]{8}$/.test(c) ? `2R-${c.slice(2, 6)}-${c.slice(6)}` : null;
};

export type VoucherInput = {
  kind: "SIM" | "AMOUNT";
  simulatorId?: string | null;
  durationMin?: number | null;
  amount?: number | null; // zł, przy AMOUNT
  delivery?: "PDF" | "PRINT";
  recipient: string;
  message?: string | null;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string | null;
  invoice?: unknown;
};

export class VoucherError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/** Wartość vouchera w groszach (dla SIM: cennik w dniu zakupu, bez promocji). */
export function voucherValue(v: Pick<VoucherInput, "kind" | "simulatorId" | "durationMin" | "amount">) {
  if (v.kind === "SIM") {
    const s = v.simulatorId ? simById(v.simulatorId) : null;
    if (!s || s.status !== "ACTIVE" || !v.durationMin) throw new VoucherError("invalid");
    return gr(priceFor(s.priceGroup, v.durationMin as Duration));
  }
  const a = Number(v.amount);
  if (!Number.isFinite(a) || a < VOUCHER.minAmount || a > VOUCHER.maxAmount) throw new VoucherError("amount");
  return Math.round(a * 100);
}

export function voucherTitle(v: Pick<Voucher, "kind" | "simulatorId" | "durationMin" | "value">) {
  if (v.kind === "SIM") return `${simById(v.simulatorId ?? "")?.name ?? "Symulator"} · ${v.durationMin} min jazdy`;
  return `${(v.value / 100).toFixed(0)} zł do wykorzystania`;
}

const addMonths = (d: Date, m: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + m);
  return x;
};

/** Nowy voucher. Online: PENDING + link Tpay. Salon: od razu aktywny (zapłacone na miejscu). */
export async function createVoucher(input: VoucherInput, opts: { source: "ONLINE" | "SALON"; createdBy?: string; paidOnSite?: boolean; method?: PayMethod; price?: number; note?: string }) {
  const value = voucherValue(input);
  // na miejscu +10 zł; panel może podać inną cenę (rabat, np. dla rodziny). Wartość vouchera zostaje pełna.
  const price = opts.price ?? value + (opts.source === "SALON" ? VOUCHER.salonFee : 0);
  let code = voucherCode();
  for (let i = 0; i < 5 && (await prisma.voucher.findUnique({ where: { code } })); i++) code = voucherCode();
  const v = await prisma.voucher.create({
    data: {
      code,
      kind: input.kind,
      simulatorId: input.kind === "SIM" ? input.simulatorId : null,
      durationMin: input.kind === "SIM" ? input.durationMin : null,
      value,
      balance: value,
      price,
      delivery: input.delivery ?? "PDF",
      recipient: input.recipient.trim(),
      message: input.message?.trim() || null,
      buyerName: input.buyerName.trim(),
      buyerEmail: input.buyerEmail.trim().toLowerCase(),
      buyerPhone: input.buyerPhone?.trim() || null,
      ...(input.invoice ? { invoiceBuyer: input.invoice as object } : {}),
      source: opts.source,
      createdBy: opts.createdBy ?? null,
      note: opts.note ?? null,
      validUntil: addMonths(new Date(), VOUCHER.validMonths),
    },
  });
  if (opts.paidOnSite) return { voucher: await voucherPaid(v.id, { provider: "onsite", method: "ONSITE" }), checkoutUrl: null };
  if (!paymentsLive()) {
    if (!testPayAllowed()) throw new VoucherError("payments_soon");
    return { voucher: await voucherPaid(v.id, { provider: "test", method: "TEST" }), checkoutUrl: `/vouchery/sukces?v=${v.id}` };
  }
  const t = await tpay<{ transactionId: string; transactionPaymentUrl: string }>("/transactions", {
    amount: price / 100,
    currency: "PLN",
    description: `2Real Simracing voucher ${code}`.slice(0, 128),
    hiddenDescription: `V:${v.id}`,
    lang: "pl",
    payer: { email: v.buyerEmail, name: v.buyerName.length >= 3 ? v.buyerName : `${v.buyerName} -`, ...(v.buyerPhone ? { phone: v.buyerPhone } : {}) },
    callbacks: {
      payerUrls: { success: `${appUrl()}/vouchery/sukces?v=${v.id}`, error: `${appUrl()}/vouchery?anulowano=1` },
      notification: { url: `${appUrl()}/api/tpay/notify` },
    },
  });
  await prisma.voucher.update({ where: { id: v.id }, data: { paymentProvider: "tpay", paymentRef: t.transactionId } });
  return { voucher: v, checkoutUrl: t.transactionPaymentUrl };
}

/** Opłacony: aktywacja + mail z PDF (raz; idempotentne przy podwójnym powiadomieniu Tpay). */
export async function voucherPaid(id: string, ref: { provider: string; ref?: string; method?: string }) {
  const { count } = await prisma.voucher.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "ACTIVE", paidAt: new Date(), paymentProvider: ref.provider, paymentRef: ref.ref ?? undefined, paymentMethod: ref.method ?? null },
  });
  const v = await prisma.voucher.findUniqueOrThrow({ where: { id } });
  if (count) {
    await sendVoucher(v).catch((e) => alarm(`voucher ${v.code} (mail)`, e));
    await issueVoucherDoc(v, voucherTitle(v)).catch((e) => alarm(`voucher ${v.code} (paragon/faktura)`, e));
  }
  return v;
}

export async function sendVoucher(v: Voucher) {
  if (v.buyerEmail.endsWith(".invalid")) return;
  const pdf = await voucherPdf(v);
  const m = voucherEmail(v);
  await sendEmail({ to: v.buyerEmail, subject: m.subject, html: m.html, text: m.text, attachments: [{ filename: `Voucher-2Real-${v.code}.pdf`, content: Buffer.from(pdf) }] });
  await prisma.voucher.update({ where: { id: v.id }, data: { sentAt: new Date() } });
}

/** Sprawdzenie płatności po powrocie z Tpay albo z crona (gdy powiadomienie zginęło). */
export async function syncVoucher(v: Voucher) {
  if (v.status !== "PENDING" || !v.paymentRef || !paymentsLive()) return v;
  const t = await tpay<{ status: string; payments?: { method?: string } }>(`/transactions/${v.paymentRef}`).catch(() => null);
  if (t && (t.status === "paid" || t.status === "correct")) return voucherPaid(v.id, { provider: "tpay", ref: v.paymentRef, method: t.payments?.method });
  return v;
}

/** Voucher, który da się teraz użyć (aktywny, ważny, z saldem). */
export async function usableVoucher(code?: string | null, now = new Date()) {
  const c = code ? cleanVoucher(code) : null;
  if (!c) return null;
  const v = await prisma.voucher.findUnique({ where: { code: c } });
  if (!v) return null;
  if (v.status !== "ACTIVE" || v.balance <= 0) return { v, error: "used" as const };
  if (v.validUntil < now) return { v, error: "expired" as const };
  return { v, error: null };
}

/** Ile voucher pokrywa z pozycji rezerwacji (po rabatach). SIM: pełna cena jazdy tego samego typu stanowiska i czasu. */
export function voucherCover(v: Voucher, items: { simulatorId: string; total: number }[], duration: number) {
  const cover = items.map(() => 0);
  if (v.kind === "SIM") {
    const want = simById(v.simulatorId ?? "");
    const i = items.findIndex((x) => simById(x.simulatorId)?.priceGroup === want?.priceGroup && duration === v.durationMin);
    if (i < 0) return { cover, error: "mismatch" as const };
    cover[i] = items[i].total;
    return { cover, error: null };
  }
  let left = v.balance;
  items.forEach((x, i) => {
    const c = Math.min(left, x.total);
    cover[i] = c;
    left -= c;
  });
  return { cover, error: null };
}

type Tx = Prisma.TransactionClient | typeof prisma;

/** Rezerwuje kwotę na voucherze dla rezerwacji (atomowo: nie zejdzie poniżej zera). */
export async function takeFromVoucher(tx: Tx, code: string, bookingId: string, amount: number, full: boolean) {
  if (amount <= 0) return true;
  const v = await tx.voucher.findUnique({ where: { code } });
  if (!v) return false;
  // SIM: zdejmujemy całą wartość (jedna jazda), kwotowy: tylko tyle, ile pokrył.
  const take = full ? v.balance : amount;
  const { count } = await tx.voucher.updateMany({ where: { id: v.id, status: "ACTIVE", balance: { gte: take } }, data: { balance: { decrement: take } } });
  if (!count) return false;
  await tx.voucherUse.create({ data: { voucherId: v.id, bookingId, amount: take, note: "Rezerwacja" } });
  await tx.voucher.updateMany({ where: { id: v.id, balance: 0 }, data: { status: "USED" } });
  return true;
}

/** Oddaje na voucher to, co zdjęła rezerwacja (odwołanie, wygaśnięcie). Idempotentne. */
export async function returnToVoucher(b: Pick<Booking, "id" | "voucherCode">, note: string) {
  if (!b.voucherCode) return 0;
  const uses = await prisma.voucherUse.findMany({ where: { bookingId: b.id } });
  const net = uses.reduce((s, u) => s + u.amount, 0);
  if (net <= 0) return 0;
  const v = await prisma.voucher.findUnique({ where: { id: uses[0].voucherId } });
  if (!v) return 0;
  await prisma.$transaction([
    prisma.voucher.update({ where: { id: v.id }, data: { balance: { increment: net }, status: v.status === "CANCELLED" ? "CANCELLED" : "ACTIVE" } }),
    prisma.voucherUse.create({ data: { voucherId: v.id, bookingId: b.id, amount: -net, note } }),
  ]);
  return net;
}

/** Rezerwacje z voucherem, które wygasły nieopłacone: kwota wraca na voucher. */
export async function releaseExpiredVoucherHolds() {
  const list = await prisma.booking.findMany({ where: { status: "EXPIRED", voucherCode: { not: null }, voucherAmount: { gt: 0 } }, select: { id: true, voucherCode: true } });
  for (const b of list) await returnToVoucher(b, "Rezerwacja wygasła bez płatności");
}
