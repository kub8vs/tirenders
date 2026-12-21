import { NextResponse } from "next/server";
import { z } from "zod";
import { staffUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { blockingWhere } from "@/lib/availability";
import { prisma } from "@/lib/db";
import { addDays, warsaw } from "@/lib/time";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Body = z.object({ action: z.enum(["close", "open"]), from: D, to: D, note: z.string().max(120).optional().default("") });

function range(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 120; d = addDays(d, 1)) out.push(d);
  return out;
}

// Panel → Kalendarz: zamknięcie salonu na dzień lub kilka dni (i ponowne otwarcie).
export async function POST(req: Request) {
  const u = await staffUser("calendar");
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || p.data.to < p.data.from) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { action, from, to, note } = p.data;
  const days = range(from, to);
  if (action === "open") {
    await prisma.closedDay.deleteMany({ where: { date: { in: days } } });
  } else {
    for (const date of days) {
      await prisma.closedDay.upsert({ where: { date }, update: { note: note || null }, create: { date, note: note || null, createdBy: u.email } });
    }
  }
  await audit(u.email, action === "close" ? "salon.close" : "salon.open", { details: `${from}${to !== from ? ` – ${to}` : ""}${note ? `: ${note}` : ""}` }).catch(() => null);
  // Rezerwacje, które już są w zamkniętych dniach: obsługa musi do tych osób zadzwonić.
  const clash = action === "close"
    ? await prisma.booking.findMany({
        where: { AND: [blockingWhere(), { start: { gte: warsaw(from, "00:00"), lt: warsaw(addDays(to, 1), "06:00") } }] },
        orderBy: { start: "asc" },
        select: { code: true, name: true, phone: true, start: true },
      })
    : [];
  return NextResponse.json({ ok: true, days: days.length, clash: clash.map((b) => ({ ...b, start: b.start.toISOString() })) });
}
