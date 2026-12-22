import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { staffUser } from "@/lib/auth";
import { BookingError, cancelBooking, refundPolicy } from "@/lib/bookings";
import { prisma } from "@/lib/db";
import { deskRow } from "@/lib/reception";
import { addDays, todayWarsaw, warsaw, zoned } from "@/lib/time";

// Zwrot w Tpay może czekać minutę (limit: jeden zwrot na minutę dla jednej płatności).
export const maxDuration = 300;

const Find = z.object({ action: z.literal("find"), q: z.string().trim().min(2).max(80) });
const Ids = z.object({ action: z.enum(["confirm", "noshow", "undo", "cancel"]), ids: z.array(z.string()).min(1).max(10) });
// Korekta ceny na miejscu: nowa cena końcowa w groszach i powód.
const Price = z.object({ action: z.literal("price"), id: z.string(), price: z.number().int().min(0).max(1_000_000), note: z.string().trim().min(2).max(200) });

const cleanCode = (s: string) => s.toUpperCase().replace(/^TIRENDERS:/, "").replace(/[^A-Z0-9]/g, "");

// Recepcja: szukanie gościa po kodzie albo nazwisku i potwierdzanie przyjścia.
export async function POST(req: Request) {
  const me = await staffUser("checkin");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);

  if (body?.action === "find") {
    const p = Find.safeParse(body);
    if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const code = cleanCode(p.data.q);
    // Kod: dokładne trafienie (każdy dzień). Nazwisko: od wczoraj do 60 dni do przodu.
    let found = code.length === 6 ? await prisma.booking.findMany({ where: { code } }) : [];
    if (!found.length) {
      const words = p.data.q.split(/\s+/).filter((w) => w.length > 1);
      found = await prisma.booking.findMany({
        where: {
          AND: words.map((w) => ({ name: { contains: w, mode: "insensitive" as const } })),
          start: { gte: warsaw(addDays(todayWarsaw(), -1), "00:00"), lt: warsaw(addDays(todayWarsaw(), 60), "00:00") },
          status: { notIn: ["EXPIRED"] },
        },
        orderBy: { start: "asc" },
        take: 20,
      });
    }
    // Grupa: dociągamy pozostałe stanowiska z tej samej rezerwacji.
    const groups = [...new Set(found.map((b) => b.groupId).filter(Boolean))] as string[];
    if (groups.length) {
      const extra = await prisma.booking.findMany({ where: { groupId: { in: groups }, id: { notIn: found.map((b) => b.id) } } });
      found = [...found, ...extra].sort((a, b) => a.start.getTime() - b.start.getTime() || a.simulatorId.localeCompare(b.simulatorId));
    }
    return NextResponse.json({ results: found.map(deskRow) });
  }

  // Zgodność ze starym check-inem: samo {code}.
  if (typeof body?.code === "string" && !body.action) {
    const b = await prisma.booking.findUnique({ where: { code: cleanCode(body.code) } });
    if (!b) return NextResponse.json({ result: "not_found" });
    body.action = "confirm";
    body.ids = [b.id];
  }

  if (body?.action === "price") {
    const d = Price.safeParse(body);
    if (!d.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const b = await prisma.booking.findUnique({ where: { id: d.data.id } });
    if (!b || !["PAID", "COMPLETED", "NO_SHOW"].includes(b.status)) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const paid = b.paidAt ? b.priceGross - b.refundAmount : 0;
    const adjust = d.data.price - paid;
    await prisma.booking.update({ where: { id: b.id }, data: { priceAdjust: adjust, priceAdjustNote: adjust ? d.data.note : null } });
    await audit(me.email, "Zmiana ceny na miejscu", { bookingId: b.id, details: `${b.code} ${b.name}: ${(paid / 100).toFixed(2)} → ${(d.data.price / 100).toFixed(2)} zł (${d.data.note})` });
    return NextResponse.json({ ok: true, adjust });
  }

  const p = Ids.safeParse(body);
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const list = await prisma.booking.findMany({ where: { id: { in: p.data.ids } } });
  const now = new Date();
  const done: string[] = [];
  const refused: { code: string; reason: string }[] = [];
  for (const b of list) {
    const onsiteDue = b.status === "PENDING" && b.paymentMethod === "ONSITE";
    if (p.data.action === "confirm" && onsiteDue) {
      // Telefoniczna z płatnością w salonie: przyszedł = zapłacił na miejscu.
      if (zoned(b.start).dateStr > todayWarsaw()) { refused.push({ code: b.code, reason: "to rezerwacja na inny dzień, zaznacz w dniu jazdy" }); continue; }
      await prisma.booking.update({ where: { id: b.id }, data: { status: b.end < now ? "COMPLETED" : "PAID", paidAt: now, paymentProvider: "onsite", holdExpiresAt: null, checkedInAt: now, checkedInBy: me.email } });
      await audit(me.email, "Przyszedł i zapłacił na miejscu", { bookingId: b.id, details: `${b.code} ${b.name}, ${(b.priceGross / 100).toFixed(2)} zł` });
      done.push(b.code);
    } else if (p.data.action === "noshow" && onsiteDue) {
      // Nie przyszedł i nie zapłacił: zwalniamy termin, bez maili i bez zwrotu.
      await prisma.booking.update({ where: { id: b.id }, data: { status: "CANCELLED", holdExpiresAt: null, note: `${b.note ? `${b.note}. ` : ""}Nie przyszedł (płatność na miejscu)` } });
      await audit(me.email, "Nie przyszedł (płatność na miejscu)", { bookingId: b.id, details: `${b.code} ${b.name}` });
      done.push(b.code);
    } else if (p.data.action === "confirm") {
      if (!["PAID", "NO_SHOW", "COMPLETED"].includes(b.status)) { refused.push({ code: b.code, reason: b.status === "PENDING" ? "nieopłacona" : "odwołana" }); continue; }
      // Przyjście można zaznaczyć w dniu jazdy (i wstecz), ale nie na kolejne dni.
      if (zoned(b.start).dateStr > todayWarsaw()) { refused.push({ code: b.code, reason: "to rezerwacja na inny dzień, zaznacz w dniu jazdy" }); continue; }
      if (b.checkedInAt && b.status !== "NO_SHOW") { done.push(b.code); continue; }
      const status = b.status === "NO_SHOW" ? (b.end < now ? "COMPLETED" : "PAID") : b.status;
      await prisma.booking.update({ where: { id: b.id }, data: { checkedInAt: b.checkedInAt ?? now, checkedInBy: b.checkedInBy ?? me.email, status } });
      await audit(me.email, "Potwierdzenie przyjścia", { bookingId: b.id, details: `${b.code} ${b.name}` });
      done.push(b.code);
    } else if (p.data.action === "cancel") {
      // Odwołanie przez recepcję (np. gość zadzwonił): zwrot wg regulaminu, termin od razu wraca do sprzedaży.
      if (!["PAID", "PENDING"].includes(b.status) || b.checkedInAt) { refused.push({ code: b.code, reason: "nie można" }); continue; }
      const amount = b.status === "PAID" ? refundPolicy(b, now).refund : 0;
      try {
        await cancelBooking(b.id, "admin", amount);
      } catch (e) {
        if (e instanceof BookingError) { refused.push({ code: b.code, reason: "nie można" }); continue; }
        throw e;
      }
      await audit(me.email, "Odwołanie przez recepcję", { bookingId: b.id, details: `${b.code} ${b.name}, zwrot ${(amount / 100).toFixed(2)} zł` });
      done.push(b.code);
    } else if (p.data.action === "noshow") {
      if (!["PAID", "COMPLETED"].includes(b.status)) { refused.push({ code: b.code, reason: "nie można" }); continue; }
      await prisma.booking.update({ where: { id: b.id }, data: { status: "NO_SHOW", checkedInAt: null, checkedInBy: null } });
      await audit(me.email, "Nie przyszedł", { bookingId: b.id, details: `${b.code} ${b.name}` });
      done.push(b.code);
    } else {
      if (!b.checkedInAt && b.status !== "NO_SHOW") { refused.push({ code: b.code, reason: "nie można" }); continue; }
      await prisma.booking.update({ where: { id: b.id }, data: { checkedInAt: null, checkedInBy: null, status: b.status === "COMPLETED" || b.status === "NO_SHOW" ? "PAID" : b.status } });
      await audit(me.email, "Cofnięcie potwierdzenia", { bookingId: b.id, details: `${b.code} ${b.name}` });
      done.push(b.code);
    }
  }
  return NextResponse.json({ ok: refused.length === 0, done, refused });
}
