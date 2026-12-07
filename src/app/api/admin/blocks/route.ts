import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { simById } from "@/config/site";
import { audit } from "@/lib/audit";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SIMS_TAG, affectedBookings } from "@/lib/sims";
import { addDays, warsaw } from "@/lib/time";

// Zaplanowane wyłączenie stanowisk na dzień i godziny (event). Podgląd (GET) pokazuje, kogo to dotknie, zanim zapiszesz.
const HM = z.string().regex(/^\d{2}:\d{2}$/);
const Range = z.object({ sims: z.array(z.string()).min(1).max(20), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), from: HM, to: HM });
const Create = Range.extend({ action: z.literal("create"), note: z.string().trim().max(200).optional() });
const Del = z.object({ action: z.literal("delete"), id: z.string() });

function window(r: z.infer<typeof Range>) {
  const start = warsaw(r.date, r.from);
  // „do 00:00” albo godzina wcześniejsza niż start = do tej godziny następnego dnia
  const end = r.to <= r.from ? warsaw(addDays(r.date, 1), r.to) : warsaw(r.date, r.to);
  return { start, end };
}

async function affected(sims: string[], start: Date, end: Date) {
  const out = [];
  for (const id of sims) for (const b of await affectedBookings(id, end, new Date(), start)) out.push({ ...b, sim: simById(id)?.name ?? id, start: b.start.toISOString() });
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export async function GET(req: Request) {
  if (!(await staffUser("service"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const u = new URL(req.url).searchParams;
  const p = Range.safeParse({ sims: (u.get("sims") ?? "").split(",").filter(Boolean), date: u.get("date"), from: u.get("from"), to: u.get("to") });
  if (!p.success) return NextResponse.json({ affected: [] });
  const { start, end } = window(p.data);
  return NextResponse.json({ affected: await affected(p.data.sims, start, end) });
}

export async function POST(req: Request) {
  const me = await staffUser("service");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const del = Del.safeParse(body);
  if (del.success) {
    const b = await prisma.simBlock.delete({ where: { id: del.data.id } }).catch(() => null);
    if (b) await audit(me.email, "Usunięte wyłączenie stanowiska", { details: `${simById(b.simulatorId)?.name} ${b.start.toISOString()}–${b.end.toISOString()}` });
    revalidateTag(SIMS_TAG);
    return NextResponse.json({ ok: true });
  }
  const c = Create.safeParse(body);
  if (!c.success || c.data.sims.some((id) => simById(id)?.status !== "ACTIVE")) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { start, end } = window(c.data);
  if (end <= new Date()) return NextResponse.json({ error: "past" }, { status: 400 });
  await prisma.simBlock.createMany({ data: c.data.sims.map((simulatorId) => ({ simulatorId, start, end, note: c.data.note || null, createdBy: me.email })) });
  revalidateTag(SIMS_TAG);
  await audit(me.email, "Zaplanowane wyłączenie stanowisk", { details: `${c.data.sims.map((id) => simById(id)?.name).join(", ")}: ${c.data.date} ${c.data.from}–${c.data.to}${c.data.note ? `, ${c.data.note}` : ""}` });
  return NextResponse.json({ ok: true, affected: await affected(c.data.sims, start, end) });
}
