import { Prisma, type Booking } from "@prisma/client";
import { BOOKING, SITE, simById } from "@/config/site";
import { isFree, validStart } from "./availability";
import { prisma } from "./db";
import { returnToVoucher, takeFromVoucher } from "./vouchers";
import { sendEmail } from "./notify";
import { createCheckout, expireCheckout, paymentStatus, refund, type PayMethod } from "./payments";
import { quote } from "./pricing";
import { serviceBlocks, services } from "./sims";
import { appUrl, cancelledEmail, confirmationEmail, rescheduledEmail, staffEmail } from "./templates";
import { MIN, zoned } from "./time";
import { alarm } from "./alarm";
import { InvoiceBuyer, invoicesLive, issueInvoice, issueReceipt, receiptsLive, noteVoucherBooking } from "./invoices";
import { bookingCode } from "./tokens";

export class BookingError extends Error {
  constructor(public code: "slot_taken" | "invalid" | "closed" | "not_allowed" | "too_soon" | "refund_no_funds" | "refund_failed" | "voucher_used" | "voucher_expired" | "voucher_mismatch") {
    super(code);
  }
}

/** Baza odrzuciła zapis, bo termin nachodzi na inną aktywną rezerwację (constraint booking_no_overlap). */
export function isOverlapError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  // 40P01: dwie osoby naraz na ten sam termin, baza przepuszcza jedną, druga dostaje „zajęte”.
  return msg.includes("booking_no_overlap") || msg.includes("23P01") || msg.includes("40P01");
}

/** Chwilowy tłok w połączeniach z bazą (np. tysiące kliknięć na otwarciu). Klient próbuje ponownie. */
export function isBusyError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return (e as { code?: string })?.code === "P2024" || msg.includes("connection pool") || msg.includes("too many connections");
}

/** Holdy, którym minęło 10 min, zwalniają termin od razu, zanim ktoś spróbuje go kupić (cron robi to też co minutę). */
async function releaseStaleHolds(tx: Prisma.TransactionClient | typeof prisma, simulatorIds: string[], start: Date, end: Date, now = new Date()) {
  const pad = BOOKING.bufferMin * MIN;
  await tx.booking.updateMany({
    where: {
      simulatorId: { in: simulatorIds },
      status: "PENDING",
      holdExpiresAt: { lte: now },
      start: { lt: new Date(end.getTime() + pad) },
      end: { gt: new Date(start.getTime() - pad) },
    },
    data: { status: "EXPIRED" },
  });
}

export type NewBooking = {
  simulatorId?: string;
  simulatorIds?: string[]; // kilka stanowisk na ten sam termin = rezerwacja grupowa z rabatem
  start: Date;
  durationMin: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  discountCode?: string | null;
  userId?: string | null;
  locale: string;
  source?: "ONLINE" | "ADMIN";
  note?: string;
  markPaid?: boolean; // tylko panel obsługi
  payLink?: boolean; // tylko panel obsługi: klient płaci linkiem z SMS-a, termin czeka do BOOKING.payLinkHours
  payOnSite?: boolean; // tylko panel obsługi: rezerwacja telefoniczna, klient płaci w salonie (termin trzymany do końca jazdy)
  invoice?: InvoiceBuyer | null; // dane do faktury na firmę
  method?: PayMethod; // metoda wybrana na stronie (BLIK, karta, Google Pay, Apple Pay)
};

/** Do kiedy rezerwacja telefoniczna czeka na zapłatę: payLinkHours, ale najpóźniej 15 min przed startem. */
function payLinkDeadline(start: Date) {
  return new Date(Math.min(Date.now() + BOOKING.payLinkHours * 60 * MIN, start.getTime() - 15 * MIN));
}

export async function createBooking(input: NewBooking) {
  const ids = [...new Set(input.simulatorIds?.length ? input.simulatorIds : input.simulatorId ? [input.simulatorId] : [])];
  const sims = ids.map((id) => simById(id));
  if (!sims.length || sims.some((s) => !s || s.status !== "ACTIVE")) throw new BookingError("invalid");
  const admin = input.source === "ADMIN";
  if (!(await validStart(input.start, input.durationMin, new Date(), admin))) throw new BookingError("closed");
  const end = new Date(input.start.getTime() + input.durationMin * MIN);
  const q = await quote(ids, input.durationMin, input.discountCode, zoned(input.start).dateStr, input.source === "ADMIN");
  if (q.voucher?.error) throw new BookingError(`voucher_${q.voucher.error}` as "voucher_used");
  const vCode = q.voucher && !q.voucher.error && q.voucher.amount > 0 ? q.voucher.code : null;
  const holdUntil = input.payOnSite ? new Date(input.start.getTime() + input.durationMin * MIN) : input.payLink ? payLinkDeadline(input.start) : new Date(Date.now() + BOOKING.holdMin * MIN);
  // Klient musi mieć choć 15 min na zapłatę linkiem.
  if (input.payLink && holdUntil.getTime() < Date.now() + 15 * MIN) throw new BookingError("too_soon");

  // Bez długiej transakcji: przy tysiącach kliknięć każda rezerwacja to kilka krótkich zapytań,
  // a o tym, kto dostał termin, decyduje ograniczenie booking_no_overlap w bazie.
  await releaseStaleHolds(prisma, ids, input.start, end);
  const service = await services();
  for (const id of ids) if (serviceBlocks(service, id, input.start, end) || !(await isFree(prisma, id, input.start, end))) throw new BookingError("slot_taken");
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const locale = input.locale === "en" ? "en" : "pl";
  // Karta gościa: zawsze najświeższe dane z ostatniej rezerwacji (notatka recepcji zostaje).
  const customer = await prisma.customer.upsert({
    where: { email },
    update: { firstName, lastName, phone, locale },
    create: { email, firstName, lastName, phone, locale },
  });
  const codes = q.items.map(() => bookingCode());
  const groupId = ids.length > 1 ? codes[0] : null;
  const rows: Prisma.BookingCreateInput[] = q.items.map((item, i) => ({
    code: codes[i],
    groupId,
    simulator: { connect: { id: item.simulatorId } },
    ...(input.userId ? { user: { connect: { id: input.userId } } } : {}),
    customer: { connect: { id: customer.id } },
    name: `${firstName} ${lastName}`,
    firstName,
    lastName,
    email,
    phone,
    start: input.start,
    end,
    durationMin: input.durationMin,
    listPriceGross: item.list,
    discountAmount: item.discount,
    discountCode: q.codeApplied ? q.code : null,
    priceGross: item.total,
    voucherCode: vCode && item.voucher > 0 ? vCode : null,
    voucherAmount: vCode ? item.voucher : 0,
    status: input.markPaid ? "PAID" : "PENDING",
    paidAt: input.markPaid ? new Date() : null,
    paymentProvider: input.markPaid ? "onsite" : null,
    paymentMethod: input.markPaid || input.payOnSite ? "ONSITE" : null,
    holdExpiresAt: input.markPaid ? null : holdUntil,
    source: input.source ?? "ONLINE",
    ...(input.invoice ? { invoiceBuyer: input.invoice } : {}),
    note: input.note ?? (q.promo ? `Promocja na otwarcie ${q.groupPercent}%${q.codeApplied ? ` + kod ${q.code}` : ""}` : q.groupPercent ? `Rabat grupowy ${q.groupPercent}% (${ids.length} stanowisk)` : undefined),
    locale,
  }));
  // Cała grupa zapisuje się w jednej transakcji albo wcale.
  const bookings: Booking[] = await prisma.$transaction(rows.map((data) => prisma.booking.create({ data }))).catch((e) => {
    // Ktoś inny kupił ten termin w tej samej chwili: baza przepuściła tylko jedną rezerwację.
    if (isOverlapError(e)) throw new BookingError("slot_taken");
    throw e;
  });

  const booking = bookings[0];
  // Voucher: zdejmujemy kwotę od razu (wraca, gdy rezerwacja wygaśnie albo zostanie odwołana).
  if (vCode) {
    const v = await prisma.voucher.findUnique({ where: { code: vCode } });
    for (const b of bookings) {
      if (b.voucherAmount <= 0) continue;
      const ok = await takeFromVoucher(prisma, vCode, b.id, b.voucherAmount, v?.kind === "SIM");
      if (!ok) {
        await prisma.booking.updateMany({ where: { id: { in: bookings.map((x) => x.id) } }, data: { status: "CANCELLED", cancelledAt: new Date() } });
        for (const x of bookings) await returnToVoucher(x, "Rezerwacja nie doszła do skutku");
        throw new BookingError("voucher_used");
      }
    }
    // Voucher pokrył całość: bez Tpay, od razu opłacona.
    if (!input.markPaid && bookings.every((b) => b.priceGross === 0)) {
      await markPaid(booking.id, { provider: "voucher", method: "VOUCHER" });
      return { booking, bookings, checkoutUrl: `/rezerwacja/sukces?b=${booking.id}` };
    }
  }
  if (input.markPaid) {
    for (const b of bookings) await afterPaid(b);
    return { booking, bookings, checkoutUrl: null };
  }
  const checkout = await createCheckout(bookings, input.method);
  if (checkout.ref) await prisma.booking.updateMany({ where: { id: { in: bookings.map((b) => b.id) } }, data: { paymentProvider: "tpay", paymentRef: checkout.ref, paymentUrl: checkout.url } });
  return { booking, bookings, checkoutUrl: checkout.url };
}

/** Czy ta rezerwacja dostaje SMS-y (w grupie tylko pierwsza, żeby nie wysyłać kilku na ten sam numer). */
export const smsLead = (b: Booking) => !b.groupId || b.groupId === b.code;

/** Wywoływane przez powiadomienie Tpay albo bramkę testową. Idempotentne. */
export async function markPaid(bookingId: string, ref: { provider: string; ref?: string; method?: string }) {
  const first = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!first?.groupId) return invoiceAfterPaid(await markOnePaid(bookingId, ref));
  const group = await prisma.booking.findMany({ where: { groupId: first.groupId }, orderBy: { createdAt: "asc" } });
  let out = first;
  for (const g of group) {
    const r = await markOnePaid(g.id, ref);
    if (g.id === first.id && r) out = r;
  }
  return invoiceAfterPaid(out);
}

/** Klient zaznaczył fakturę na firmę: wystawiamy ją w Fakturowni i wysyłamy mailem. Błąd nie psuje rezerwacji (alarm + ponowienie w panelu). */
// Osoba prywatna: paragon w Fakturowni, który sama drukuje drukarka fiskalna (gdy FAKTUROWNIA_PARAGONY=1).
async function invoiceAfterPaid<T extends Booking | null>(b: T): Promise<T> {
  if (!b || b.status !== "PAID" || b.invoiceNumber || !invoicesLive() || b.priceGross <= 0) return b;
  if (!b.invoiceBuyer && !receiptsLive()) return b;
  try {
    if (b.invoiceBuyer) await issueInvoice(b);
    else await issueReceipt(b);
  } catch (e) {
    await alarm(b.invoiceBuyer ? "faktura" : "paragon", e);
  }
  return b;
}

/** Zapasowe potwierdzenie płatności po powrocie z Tpay (gdy powiadomienie się spóźnia albo nie dociera). */
export async function syncPayment(b: Booking) {
  if (!b.paymentRef || !["PENDING", "EXPIRED"].includes(b.status)) return b;
  const st = await paymentStatus(b.paymentRef);
  if (!st?.paid) return b;
  return (await markPaid(b.id, { provider: "tpay", ref: b.paymentRef, method: st.method })) ?? b;
}

async function markOnePaid(bookingId: string, ref: { provider: string; ref?: string; method?: string }) {
  const b = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!b || (b.status !== "PENDING" && b.status !== "EXPIRED")) return b;

  const paidData = { paymentProvider: ref.provider, paymentRef: ref.ref ?? b.paymentRef, paymentMethod: ref.method ?? null, paidAt: new Date() };
  // Zmiana statusu tylko z PENDING/EXPIRED: gdy Tpay wyśle to samo powiadomienie dwa razy naraz,
  // tylko jedno przejdzie, więc klient dostanie jeden mail i jeden SMS.
  const claimable = { id: b.id, status: { in: ["PENDING", "EXPIRED"] } };
  let claimed: number;
  try {
    ({ count: claimed } = await prisma.booking.updateMany({ where: claimable, data: { ...paidData, status: "PAID", holdExpiresAt: null } }));
  } catch (e) {
    if (!isOverlapError(e)) throw e;
    // Zapłacił po wygaśnięciu blokady, a termin w międzyczasie kupił ktoś inny: pełny zwrot.
    const { count } = await prisma.booking.updateMany({
      where: claimable,
      data: { ...paidData, status: "REFUNDED", refundAmount: b.priceGross, cancelledAt: new Date() },
    });
    const updated = await prisma.booking.findUniqueOrThrow({ where: { id: b.id } });
    if (count === 1) {
      await refund(updated, updated.priceGross);
      const m = cancelledEmail(updated, updated.priceGross, "conflict");
      await sendEmail({ to: updated.email, ...m, bookingId: updated.id });
    }
    return updated;
  }
  const updated = await prisma.booking.findUniqueOrThrow({ where: { id: b.id } });
  if (claimed !== 1) return updated;
  // Opłacona po wygaśnięciu: voucher mógł już wrócić na kod, zdejmujemy go ponownie.
  if (b.status === "EXPIRED" && updated.voucherCode && updated.voucherAmount > 0) {
    const net = (await prisma.voucherUse.findMany({ where: { bookingId: b.id } })).reduce((a, u) => a + u.amount, 0);
    const v = await prisma.voucher.findUnique({ where: { code: updated.voucherCode } });
    if (net <= 0 && !(await takeFromVoucher(prisma, updated.voucherCode, b.id, updated.voucherAmount, v?.kind === "SIM"))) await alarm(`voucher ${updated.voucherCode} (rezerwacja ${updated.code} opłacona po wygaśnięciu, voucher już wykorzystany)`, new Error("voucher"));
  }
  if (updated.discountCode) await prisma.discountCode.update({ where: { code: updated.discountCode }, data: { uses: { increment: 1 } } }).catch(() => null);
  if (updated.voucherCode && updated.voucherAmount > 0) {
    // Termin jazdy z vouchera: w historii vouchera i w notatce jego dokumentu w Fakturowni.
    const when = new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }).format(updated.start);
    const line = `Rezerwacja ${updated.code}: ${when}, ${updated.durationMin} min, ${simById(updated.simulatorId)?.name ?? updated.simulatorId}`;
    await prisma.voucherUse.updateMany({ where: { bookingId: updated.id, amount: { gt: 0 } }, data: { note: line } }).catch(() => null);
    await noteVoucherBooking(updated.voucherCode, line).catch((e) => alarm(`voucher ${updated.voucherCode} (notatka w Fakturowni)`, e));
  }
  await afterPaid(updated);
  return updated;
}

async function afterPaid(b: Booking) {
  // Rezerwacja dopisana wstecz w panelu (jazda już się odbyła): bez maili.
  if (b.end.getTime() < Date.now()) return;
  const m = confirmationEmail(b);
  // Regulamin § 5 ust. 8: potwierdzenie z regulaminem w załączniku.
  const terms = [{ filename: "Regulamin-2realsimracing.pdf", path: `${appUrl()}/dokumenty/regulamin-2realsimracing.pdf` }];
  await sendEmail({ to: b.email, subject: m.subject, html: m.html, text: m.text, attachments: terms, bookingId: b.id });
  // Rezerwacja zrobiona w ciągu 24 h: przypomnienie 24 h nie ma sensu.
  if (b.start.getTime() - Date.now() < 24 * 60 * MIN) await prisma.booking.update({ where: { id: b.id }, data: { remind24At: new Date(0) } });
  const staff = process.env.STAFF_NOTIFY_EMAIL;
  if (staff) {
    const s = staffEmail(b);
    await sendEmail({ to: staff, ...s, bookingId: b.id });
  }
}

/** Ile zwrócić, gdy klient odwołuje teraz. */
export function refundPolicy(b: Booking, now = new Date()) {
  const hoursLeft = (b.start.getTime() - now.getTime()) / 3_600_000;
  return {
    // Regulamin § 8 ust. 5: po zmianie terminu później niż 3 h przed sesją zwrot już nie wraca.
    canCancel: b.status === "PAID" && hoursLeft >= BOOKING.freeCancelHours && !b.lateChange,
    canReschedule: b.status === "PAID" && hoursLeft > BOOKING.rescheduleHours,
    refund: hoursLeft >= BOOKING.freeCancelHours && !b.lateChange ? b.priceGross : 0,
  };
}

/** opts.closure: odwołanie, bo salon będzie zamknięty (panel → Zamknięcie salonu): pełny zwrot i mail z przeprosinami. */
export async function cancelBooking(id: string, by: "customer" | "admin", refundOverride?: number, opts: { closure?: string } = {}) {
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b) throw new BookingError("invalid");
  if (b.status === "PENDING") {
    if (b.paymentRef) await expireCheckout(b.paymentRef);
    const c = await prisma.booking.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    await returnToVoucher(c, "Rezerwacja odwołana przed płatnością");
    if (opts.closure !== undefined) await sendEmail({ to: c.email, ...cancelledEmail(c, 0, "closure", opts.closure), bookingId: c.id }).catch(() => {});
    return c;
  }
  const policy = refundPolicy(b);
  if (by === "customer" && !policy.canCancel) throw new BookingError("not_allowed");
  if (b.status !== "PAID") throw new BookingError("not_allowed");
  const amount = by === "admin" ? Math.min(refundOverride ?? b.priceGross, b.priceGross) : policy.refund;
  try {
    await refund(b, amount);
  } catch (e) {
    // Tpay odmówił zwrotu (najczęściej: za mało środków na saldzie Tpay, bo wypłaty idą na konto). Rezerwacja zostaje opłacona.
    await alarm(`zwrot ${b.code}`, e);
    throw new BookingError(String((e as Error)?.message ?? e).includes("no_sufficient_funds") ? "refund_no_funds" : "refund_failed");
  }
  const updated = await prisma.booking.update({
    where: { id },
    data: { status: amount > 0 ? "REFUNDED" : "CANCELLED", refundAmount: amount, cancelledAt: new Date() },
  });
  // Część opłacona voucherem wraca na voucher, gdy przysługuje zwrot (wg regulaminu albo decyzją obsługi).
  if (b.voucherAmount > 0 && (by === "admin" ? refundOverride === undefined || refundOverride > 0 || b.priceGross === 0 : policy.canCancel)) await returnToVoucher(b, "Rezerwacja odwołana");
  const m = opts.closure !== undefined ? cancelledEmail(updated, amount, "closure", opts.closure) : cancelledEmail(updated, amount, by === "admin" ? "admin" : "customer");
  await sendEmail({ to: updated.email, ...m, bookingId: updated.id });
  return updated;
}

/** Odwołanie całej rezerwacji grupowej (kilka stanowisk, jedna płatność): JEDEN zwrot w Tpay na całą kwotę
 *  (Tpay przyjmuje najwyżej jeden zwrot na minutę dla tej samej płatności) i jeden mail do klienta. */
export async function cancelGroup(id: string, refundOverride?: number) {
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b) throw new BookingError("invalid");
  if (!b.groupId) return [await cancelBooking(id, "admin", refundOverride)];
  const group = await prisma.booking.findMany({ where: { groupId: b.groupId, status: { in: ["PAID", "PENDING"] } }, orderBy: { createdAt: "asc" } });
  if (!group.length) throw new BookingError("not_allowed");
  const out: Booking[] = [];
  for (const g of group.filter((x) => x.status === "PENDING")) out.push(await cancelBooking(g.id, "admin"));
  const paid = group.filter((x) => x.status === "PAID");
  if (!paid.length) return out;
  // Różne płatności w jednej grupie (wyjątek): każde stanowisko osobno, po kolei.
  if (new Set(paid.map((x) => `${x.paymentProvider}|${x.paymentRef}`)).size > 1) {
    for (const g of paid) out.push(await cancelBooking(g.id, "admin", refundOverride === undefined ? undefined : 0));
    return out;
  }
  const total = paid.reduce((s, x) => s + x.priceGross, 0);
  const amount = Math.min(refundOverride ?? total, total);
  try {
    await refund(paid[0], amount);
  } catch (e) {
    await alarm(`zwrot ${b.groupId}`, e);
    throw new BookingError(String((e as Error)?.message ?? e).includes("no_sufficient_funds") ? "refund_no_funds" : "refund_failed");
  }
  // Kwota zwrotu rozpisana na stanowiska proporcjonalnie do ceny (reszta z zaokrągleń na ostatnie).
  let left = amount;
  for (const [i, g] of paid.entries()) {
    const share = i === paid.length - 1 ? left : total > 0 ? Math.round((amount * g.priceGross) / total) : 0;
    left -= share;
    const u = await prisma.booking.update({ where: { id: g.id }, data: { status: share > 0 ? "REFUNDED" : "CANCELLED", refundAmount: share, cancelledAt: new Date() } });
    if (g.voucherAmount > 0 && (refundOverride === undefined || refundOverride > 0 || g.priceGross === 0)) await returnToVoucher(g, "Rezerwacja odwołana");
    out.push(u);
  }
  const lead = out.find((x) => x.code === b.groupId) ?? out[out.length - 1];
  await sendEmail({ to: lead.email, ...cancelledEmail(lead, amount, "admin"), bookingId: lead.id }).catch(() => {});
  return out;
}

/** Przywrócenie odwołanej (bez zwrotu) opłaconej rezerwacji, gdy termin nadal jest wolny. Klient dostaje ponownie potwierdzenie. */
export async function restoreBooking(id: string) {
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b || b.status !== "CANCELLED" || !b.paidAt || b.refundAmount > 0 || b.start <= new Date()) throw new BookingError("not_allowed");
  let updated: Booking;
  try {
    updated = await prisma.booking.update({ where: { id }, data: { status: "PAID", cancelledAt: null } });
  } catch {
    throw new BookingError("slot_taken");
  }
  const m = confirmationEmail(updated);
  await sendEmail({ to: updated.email, ...m, bookingId: updated.id }).catch(() => {});
  return updated;
}

export async function rescheduleBooking(id: string, newStart: Date, newSimId: string | null, by: "customer" | "admin") {
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b) throw new BookingError("invalid");
  if (by === "customer" && !refundPolicy(b).canReschedule) throw new BookingError("not_allowed");
  if (!(await validStart(newStart, b.durationMin, new Date(), by === "admin"))) throw new BookingError("closed");
  const simulatorId = newSimId ?? b.simulatorId;
  const sim = simById(simulatorId);
  if (!sim || sim.status !== "ACTIVE") throw new BookingError("invalid");
  // Zmiana na droższe stanowisko wymagałaby dopłaty – klient może wybrać tylko tę samą grupę cenową.
  if (by === "customer" && sim.priceGroup !== simById(b.simulatorId)?.priceGroup) throw new BookingError("not_allowed");
  const end = new Date(newStart.getTime() + b.durationMin * MIN);
  if (serviceBlocks(await services(), simulatorId, newStart, end)) throw new BookingError("slot_taken");
  const updated = await prisma.$transaction(async (tx) => {
    await releaseStaleHolds(tx, [simulatorId], newStart, end);
    if (!(await isFree(tx, simulatorId, newStart, end, b.id))) throw new BookingError("slot_taken");
    return tx.booking.update({
      where: { id },
      data: {
        start: newStart,
        end,
        simulatorId,
        remind24At: newStart.getTime() - Date.now() < 24 * 60 * MIN ? new Date(0) : null,
        remind10At: null,
        lateChange: b.lateChange || b.start.getTime() - Date.now() < BOOKING.freeCancelHours * 3_600_000,
      },
    });
  }).catch((e) => {
    if (isOverlapError(e)) throw new BookingError("slot_taken");
    throw e;
  });
  const m = rescheduledEmail(updated);
  await sendEmail({ to: updated.email, ...m, bookingId: updated.id });
  return updated;
}

export const contactLine = () => SITE.phone ?? SITE.email;
