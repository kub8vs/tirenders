import { prisma } from "./db";
import { sendEmail, sendSms } from "./notify";
import { smsLead, syncPayment } from "./bookings";
import { expireCheckout } from "./payments";
import { reminder24, reminderSms, reviewEmail } from "./templates";
import { MIN, zoned } from "./time";
import { HOURS } from "@/config/site";
import { fiscalizePending, issueMissingVoucherDocs } from "./invoices";
import { releaseExpiredVoucherHolds, syncVoucher, voucherTitle } from "./vouchers";

/** Uruchamiane co minutę (Vercel Cron lub zewnętrzny ping). */
export async function tick(now = new Date()) {
  const out = { expired: 0, recovered: 0, r24: 0, r10: 0, reviews: 0, completed: 0, fiscal: null as null | Record<string, number> };

  // 0. Zaległe paragony na drukarkę: co 5 min, od godziny przed otwarciem do pół godziny po zamknięciu (wtedy działa komputer w salonie).
  const z = zoned(now);
  const h = HOURS[z.dow];
  const minute = z.hh * 60 + z.mm;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  if (h && z.mm % 5 === 0 && minute >= toMin(h.open) - 60 && minute <= toMin(h.close) + 30) {
    out.fiscal = await fiscalizePending().catch(() => null);
  }

  // 1. Nieopłacone holdy po 10 min wracają do puli.
  const stale = await prisma.booking.findMany({ where: { status: "PENDING", holdExpiresAt: { lt: now } } });
  for (const b of stale) {
    await prisma.booking.update({ where: { id: b.id }, data: { status: "EXPIRED" } });
    if (b.paymentRef) await expireCheckout(b.paymentRef);
    out.expired++;
  }

  await releaseExpiredVoucherHolds().catch(() => null);
  await issueMissingVoucherDocs(voucherTitle).catch(() => null);

  // 1b. Siatka bezpieczeństwa: co 10 min sprawdzamy w Tpay nieopłacone rezerwacje z ostatnich 7 dni.
  // Gdy powiadomienie z Tpay zginęło, a klient zapłacił, rezerwacja i tak zostaje opłacona (mail, faktura, paragon).
  if (now.getUTCMinutes() % 10 === 3) {
    const open = await prisma.booking.findMany({
      where: { status: { in: ["PENDING", "EXPIRED"] }, paymentRef: { not: null }, createdAt: { gt: new Date(now.getTime() - 7 * 24 * 60 * MIN) } },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    const seen = new Set<string>();
    for (const b of open) {
      if (seen.has(b.paymentRef!)) continue;
      seen.add(b.paymentRef!);
      const r = await syncPayment(b).catch(() => null);
      if (r && r.status === "PAID") out.recovered++;
    }
    // Vouchery opłacone, a bez powiadomienia z Tpay.
    const vs = await prisma.voucher.findMany({ where: { status: "PENDING", paymentRef: { not: null }, createdAt: { gt: new Date(now.getTime() - 7 * 24 * 60 * MIN) } }, take: 20 });
    for (const v of vs) await syncVoucher(v).catch(() => null);
  }

  // 2. Przypomnienie 24 h przed: tylko mail (potwierdzenia i przypomnienia mailowe są darmowe).
  const due24 = await prisma.booking.findMany({
    where: { status: "PAID", remind24At: null, start: { lte: new Date(now.getTime() + 24 * 60 * MIN), gt: new Date(now.getTime() + 3 * 60 * MIN) } },
  });
  for (const b of due24) {
    const r = reminder24(b);
    await prisma.booking.update({ where: { id: b.id }, data: { remind24At: now } });
    await sendEmail({ to: b.email, ...r.email, bookingId: b.id });
    out.r24++;
  }

  // 3. SMS 2 h przed (jedyny SMS do klienta; pole remind10At = "przypomnienie SMS wysłane").
  // Okno 90–120 min: kto zarezerwował na ostatnią chwilę, nie dostaje SMS-a "za 2 godziny".
  const due2h = await prisma.booking.findMany({
    where: { status: "PAID", remind10At: null, start: { lte: new Date(now.getTime() + 120 * MIN), gt: new Date(now.getTime() + 90 * MIN) } },
  });
  for (const b of due2h) {
    await prisma.booking.update({ where: { id: b.id }, data: { remind10At: now } });
    if (smsLead(b)) await sendSms(b.phone, reminderSms(b), b.id);
    out.r10++;
  }

  // 4. Po sesji: status + prośba o opinię (godzinę po końcu, tylko dla tych, co przyszli).
  // Jednym zapytaniem z warunkiem na obecność: nie nadpisze przyjścia zaznaczonego w tej samej chwili.
  const came = await prisma.booking.updateMany({ where: { status: "PAID", end: { lt: now }, checkedInAt: { not: null } }, data: { status: "COMPLETED" } });
  const missed = await prisma.booking.updateMany({ where: { status: "PAID", end: { lt: now }, checkedInAt: null }, data: { status: "NO_SHOW" } });
  out.completed += came.count + missed.count;
  const reviews = await prisma.booking.findMany({ where: { status: "COMPLETED", reviewAt: null, end: { lt: new Date(now.getTime() - 60 * MIN) } } });
  for (const b of reviews) {
    await prisma.booking.update({ where: { id: b.id }, data: { reviewAt: now } });
    await sendEmail({ to: b.email, ...reviewEmail(b), bookingId: b.id });
    out.reviews++;
  }
  return out;
}

export function cronAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return req.headers.get("authorization") === `Bearer ${secret}`;
}
