import { NextResponse } from "next/server";
import { z } from "zod";
import { BOOKING } from "@/config/site";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { canSee, staffUser } from "@/lib/auth";
import { BookingError, cancelBooking, cancelGroup, createBooking, rescheduleBooking, restoreBooking } from "@/lib/bookings";
import { sendEmail, sendSms } from "@/lib/notify";
import { confirmationEmail, payLinkEmail, payLinkSms } from "@/lib/templates";
import { warsaw } from "@/lib/time";
import { payUrl } from "@/lib/tokens";

// Zwrot w Tpay może czekać minutę (limit: jeden zwrot na minutę dla jednej płatności).
export const maxDuration = 300;


const Create = z.object({
  action: z.literal("create"),
  simulatorIds: z.array(z.string()).min(1),
  // dzień i godzina w czasie warszawskim (serwer sam liczy strefę i zmianę czasu)
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  durationMin: z.number().int().refine((d) => BOOKING.durations.includes(d as never)),
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(80),
  email: z.union([z.string().trim().email().max(160), z.literal("")]).optional().default(""),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{8,18}$/),
  discountCode: z.string().trim().max(40).optional().nullable(),
  // link = klient płaci przez stronę linkiem, onsite = płaci w salonie
  payment: z.enum(["link", "onsite"]).optional().default("link"),
});
// Gość „z buta”: rezerwacja od ręki w salonie, zapłacona na miejscu albo z linkiem do zapłaty.
const Walkin = z.object({
  action: z.literal("walkin"),
  simulatorIds: z.array(z.string()).min(1),
  start: z.string().datetime(),
  durationMin: z.number().int().refine((d) => BOOKING.durations.includes(d as never)),
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().max(80).optional().default(""),
  email: z.union([z.string().trim().email().max(160), z.literal("")]).optional().default(""),
  phone: z.union([z.string().trim().regex(/^[+\d][\d\s-]{8,18}$/), z.literal("")]).optional().default(""),
  paid: z.boolean(),
  arrived: z.boolean().optional().default(true),
  // faktycznie zapłacona kwota w groszach (puste = cennik z rabatami)
  price: z.number().int().min(0).max(1_000_000).optional(),
  discountCode: z.string().trim().max(40).optional().nullable(),
});
const Cancel = z.object({ action: z.literal("cancel"), id: z.string(), refund: z.number().int().min(0).optional() });
const Move = z.object({ action: z.literal("move"), id: z.string(), start: z.string().datetime(), simulatorId: z.string().optional() });

export async function POST(req: Request) {
  const me = await staffUser("calendar");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  try {
    if (body?.action === "create") {
      const d = Create.parse(body);
      if (d.payment === "onsite") {
        // Telefonicznie, płatność w salonie: termin trzymany do końca jazdy; „Przyszedł” w kalendarzu = przyszedł i zapłacił.
        const email = d.email || `tel-${Date.now().toString(36)}@brak-maila.invalid`;
        const { bookings } = await createBooking({ simulatorIds: d.simulatorIds, start: warsaw(d.date, d.time), durationMin: d.durationMin, firstName: d.firstName, lastName: d.lastName, email, phone: d.phone, discountCode: d.discountCode || null, locale: "pl", source: "ADMIN", payOnSite: true, note: "Telefonicznie, płatność na miejscu" });
        const lead = bookings[0];
        await audit(me.email, "Rezerwacja telefoniczna (płatność na miejscu)", { bookingId: lead.id, details: `${bookings.map((x) => x.code).join(", ")} ${lead.name}` });
        if (d.email) await sendEmail({ to: d.email, ...confirmationEmail({ ...lead, priceGross: bookings.reduce((a, b) => a + b.priceGross, 0) }, true), bookingId: lead.id });
        return NextResponse.json({ ok: true, onsite: true, codes: bookings.map((b) => b.code), total: bookings.reduce((a, b) => a + b.priceGross, 0), mailed: !!d.email });
      }
      if (!d.email) return NextResponse.json({ error: "need_email" }, { status: 400 });
      // Rezerwacja telefoniczna, płatność przez stronę: wszystkie stanowiska jako jedna grupa i jedna płatność.
      // Termin jest zablokowany od razu; jeśli klient nie zapłaci w czasie, wraca do sprzedaży.
      const { bookings } = await createBooking({ simulatorIds: d.simulatorIds, start: warsaw(d.date, d.time), durationMin: d.durationMin, firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, discountCode: d.discountCode || null, locale: "pl", source: "ADMIN", payLink: true });
      const lead = bookings[0];
      await audit(me.email, "Rezerwacja telefoniczna", { bookingId: lead.id, details: `${bookings.map((x) => x.code).join(", ")} ${lead.name}` });
      const sms = (await sendSms(lead.phone, payLinkSms(bookings), lead.id)) && !!process.env.SMSAPI_TOKEN;
      await sendEmail({ to: lead.email, ...payLinkEmail(bookings), bookingId: lead.id });
      return NextResponse.json({ ok: true, codes: bookings.map((b) => b.code), payUrl: payUrl(lead.code), holdExpiresAt: lead.holdExpiresAt, sms });
    }
    if (body?.action === "walkin") {
      const d = Walkin.parse(body);
      if (!d.paid && (!d.email || !d.phone)) return NextResponse.json({ error: "need_contact" }, { status: 400 });
      const email = d.email || `gosc-${Date.now().toString(36)}@brak-maila.invalid`;
      const { bookings } = await createBooking({ simulatorIds: d.simulatorIds, start: new Date(d.start), durationMin: d.durationMin, firstName: d.firstName, lastName: d.lastName || "(z buta)", email, phone: d.phone || "-", discountCode: d.discountCode || null, locale: "pl", source: "ADMIN", markPaid: d.paid, payLink: !d.paid, note: d.paid ? "Z buta, zapłacone na miejscu" : "Z buta, link do zapłaty" });
      // Dopisywanie wstecz: data płatności = start jazdy, żeby statystyki dnia się zgadzały.
      const st = new Date(d.start);
      const past = st.getTime() < Date.now();
      const ended = st.getTime() + d.durationMin * 60_000 < Date.now();
      if (d.paid) {
        for (const [i, b] of bookings.entries()) {
          let priceGross = b.priceGross;
          if (d.price !== undefined) {
            // kwotę dzielimy po równo na stanowiska (reszta groszy na pierwsze)
            const per = Math.floor(d.price / bookings.length);
            priceGross = per + (i === 0 ? d.price - per * bookings.length : 0);
          }
          await prisma.booking.update({
            where: { id: b.id },
            data: {
              ...(d.price !== undefined ? { priceGross, discountAmount: Math.max(0, b.listPriceGross - priceGross) } : {}),
              ...(past ? { paidAt: st } : {}),
              ...(d.arrived ? { checkedInAt: past ? st : new Date(), checkedInBy: me.email, ...(ended ? { status: "COMPLETED" } : {}) } : ended ? { status: "NO_SHOW" } : {}),
            },
          });
          b.priceGross = priceGross;
        }
      }
      const lead = bookings[0];
      await audit(me.email, "Rezerwacja z buta", { bookingId: lead.id, details: `${bookings.map((x) => x.code).join(", ")} ${lead.name}${d.paid ? ", zapłacone na miejscu" : ""}${past ? " (dopisana wstecz)" : ""}` });
      if (!d.paid) {
        await sendSms(lead.phone, payLinkSms(bookings), lead.id);
        await sendEmail({ to: lead.email, ...payLinkEmail(bookings), bookingId: lead.id });
      }
      return NextResponse.json({ ok: true, codes: bookings.map((b) => b.code), total: bookings.reduce((a, b) => a + b.priceGross, 0) });
    }
    if (body?.action === "cancel") {
      const d = Cancel.parse(body);
      // Odwołanie ze zwrotem pieniędzy tylko właściciel.
      if (!canSee(me, "refunds")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
      const b = await cancelBooking(d.id, "admin", d.refund);
      await audit(me.email, "Odwołanie i zwrot", { bookingId: b.id, details: `${b.code} ${b.name}, zwrot ${(b.refundAmount / 100).toFixed(2)} zł` });
      return NextResponse.json({ ok: true, status: b.status });
    }
    if (body?.action === "cancel-group") {
      const d = Cancel.extend({ action: z.literal("cancel-group") }).parse(body);
      if (!canSee(me, "refunds")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
      const list = await cancelGroup(d.id, d.refund);
      const sum = list.reduce((s, b) => s + b.refundAmount, 0);
      await audit(me.email, "Odwołanie całej rezerwacji i zwrot", { bookingId: d.id, details: `${list.map((b) => b.code).join(", ")} ${list[0]?.name ?? ""}, zwrot ${(sum / 100).toFixed(2)} zł` });
      return NextResponse.json({ ok: true, count: list.length });
    }
    if (body?.action === "restore") {
      const id = z.string().parse(body.id);
      const b = await restoreBooking(id);
      await audit(me.email, "Przywrócenie rezerwacji", { bookingId: b.id, details: `${b.code} ${b.name}` });
      return NextResponse.json({ ok: true });
    }
    if (body?.action === "move") {
      const d = Move.parse(body);
      const b = await rescheduleBooking(d.id, new Date(d.start), d.simulatorId ?? null, "admin");
      await audit(me.email, "Przeniesienie rezerwacji", { bookingId: b.id, details: `${b.code} na ${b.start.toISOString()}` });
      return NextResponse.json({ ok: true, start: b.start });
    }
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.code }, { status: 409 });
    if (e instanceof z.ZodError) return NextResponse.json({ error: "invalid" }, { status: 400 });
    throw e;
  }
  return NextResponse.json({ error: "invalid" }, { status: 400 });
}
