import { NextResponse } from "next/server";
import { z } from "zod";
import { canSee, staffUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { BookingError, cancelBooking } from "@/lib/bookings";
import { rules, salonChanged, type Rule } from "@/lib/closures";
import { prisma } from "@/lib/db";
import { salonClashes } from "@/lib/salonClash";
import { addDays } from "@/lib/time";

export const maxDuration = 300;

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const T = z.string().regex(/^([01]\d|2[0-4]):[0-5]\d$/);
const Add = z.object({
  action: z.literal("add"),
  kind: z.enum(["CLOSED", "HOURS", "BREAK"]),
  from: D,
  to: D,
  weekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
  open: T.nullable().optional(),
  close: T.nullable().optional(),
  note: z.string().max(120).optional().default(""),
  message: z.string().max(240).optional().default(""),
  messageDays: z.number().int().min(0).max(60).optional().default(7),
});
const Holidays = z.object({ action: z.literal("holidays"), days: z.array(z.object({ date: D, name: z.string().max(60) })).min(1).max(20) });
const ByDay = z.object({ action: z.literal("open-day"), date: D });
const Del = z.object({ action: z.literal("delete"), id: z.string() });
const CancelClash = z.object({ action: z.literal("cancel-clash"), id: z.string(), note: z.string().max(120).optional().default("") });

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const describe = (r: { kind: string; dateFrom: string; dateTo: string; open?: string | null; close?: string | null; note?: string | null }) =>
  `${r.kind} ${r.dateFrom}${r.dateTo !== r.dateFrom ? `–${r.dateTo}` : ""}${r.open || r.close ? ` ${r.open ?? ""}–${r.close ?? ""}` : ""}${r.note ? `: ${r.note}` : ""}`;

// Panel → Zamknięcie salonu: dodawanie i usuwanie reguł, święta, odwołanie kolidującej rezerwacji z przeprosinami.
export async function POST(req: Request) {
  const u = await staffUser("calendar");
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  try {
    if (body?.action === "add") {
      const p = Add.safeParse(body);
      if (!p.success || p.data.to < p.data.from || addDays(p.data.from, 400) < p.data.to) return NextResponse.json({ error: "invalid" }, { status: 400 });
      const d = p.data;
      const open = d.kind === "CLOSED" ? null : d.open || null;
      const close = d.kind === "CLOSED" ? null : d.close || null;
      if (d.kind === "BREAK" && (!open || !close || toMin(close) <= toMin(open))) return NextResponse.json({ error: "hours" }, { status: 400 });
      if (d.kind === "HOURS" && (!open && !close)) return NextResponse.json({ error: "hours" }, { status: 400 });
      if (d.kind === "HOURS" && open && close && toMin(close) <= toMin(open)) return NextResponse.json({ error: "hours" }, { status: 400 });
      const r = await prisma.salonRule.create({
        data: { kind: d.kind, dateFrom: d.from, dateTo: d.to, weekdays: [...new Set(d.weekdays)].sort(), open, close, note: d.note || null, message: d.message.trim() || null, messageDays: d.messageDays, createdBy: u.email },
      });
      salonChanged();
      await audit(u.email, "salon.rule.add", { details: describe(r) });
      const rule: Rule = { ...r, kind: r.kind as Rule["kind"], createdAt: r.createdAt.toISOString() };
      return NextResponse.json({ ok: true, id: r.id, clash: await salonClashes([rule]) });
    }
    if (body?.action === "holidays") {
      const d = Holidays.parse(body);
      for (const h of d.days) await prisma.salonRule.create({ data: { kind: "CLOSED", dateFrom: h.date, dateTo: h.date, note: h.name, createdBy: u.email } });
      salonChanged();
      await audit(u.email, "salon.rule.holidays", { details: d.days.map((h) => h.date).join(", ") });
      return NextResponse.json({ ok: true, count: d.days.length });
    }
    if (body?.action === "delete") {
      const d = Del.parse(body);
      const r = await prisma.salonRule.delete({ where: { id: d.id } }).catch(() => null);
      salonChanged();
      if (r) await audit(u.email, "salon.rule.delete", { details: describe(r) });
      return NextResponse.json({ ok: true });
    }
    if (body?.action === "open-day") {
      // Otwiera salon jednego dnia: zamknięcia na ten dzień znikają, dłuższe zakresy dzielą się na dwa.
      const d = ByDay.parse(body);
      const hits = (await prisma.salonRule.findMany({ where: { kind: "CLOSED", dateFrom: { lte: d.date }, dateTo: { gte: d.date } } }));
      for (const r of hits) {
        await prisma.salonRule.delete({ where: { id: r.id } });
        const keep = { kind: r.kind, weekdays: r.weekdays, note: r.note, message: r.message, messageDays: r.messageDays, createdBy: r.createdBy, createdAt: r.createdAt };
        if (r.dateFrom < d.date) await prisma.salonRule.create({ data: { ...keep, dateFrom: r.dateFrom, dateTo: addDays(d.date, -1) } });
        if (r.dateTo > d.date) await prisma.salonRule.create({ data: { ...keep, dateFrom: addDays(d.date, 1), dateTo: r.dateTo } });
      }
      salonChanged();
      await audit(u.email, "salon.open", { details: d.date });
      return NextResponse.json({ ok: true });
    }
    if (body?.action === "cancel-clash") {
      // Jedna rezerwacja naraz (bez hurtowego odwoływania): pełny zwrot + mail z przeprosinami.
      if (!canSee(u, "refunds")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
      const d = CancelClash.parse(body);
      const list = await rules();
      const clash = (await salonClashes(list)).find((c) => c.id === d.id);
      if (!clash) return NextResponse.json({ error: "not_clash" }, { status: 400 });
      const note = list.find((r) => r.id === clash.ruleId)?.note ?? "";
      const b = await cancelBooking(d.id, "admin", undefined, { closure: note });
      await audit(u.email, "Odwołanie (salon zamknięty)", { bookingId: b.id, details: `${b.code} ${b.name}, zwrot ${(b.refundAmount / 100).toFixed(2)} zł` });
      return NextResponse.json({ ok: true, status: b.status, refund: b.refundAmount });
    }
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.code }, { status: 400 });
    if (e instanceof z.ZodError) return NextResponse.json({ error: "invalid" }, { status: 400 });
    throw e;
  }
}
