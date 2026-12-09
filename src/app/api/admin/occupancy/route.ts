import { NextResponse } from "next/server";
import { SIMULATORS, bufferAfter } from "@/config/site";
import { staffUser } from "@/lib/auth";
import { blockingWhere, dayWindow } from "@/lib/availability";
import { prisma } from "@/lib/db";
import { services } from "@/lib/sims";

/** Zajętość stanowisk w danym dniu (rezerwacje, serwis, eventy) do kalendarza przy rezerwacji telefonicznej. */
export async function GET(req: Request) {
  if (!(await staffUser("calendar"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const date = new URL(req.url).searchParams.get("date") ?? "";
  const win = /^\d{4}-\d{2}-\d{2}$/.test(date) ? dayWindow(date) : null;
  if (!win) return NextResponse.json({ busy: [] });
  const now = new Date();
  const ids = SIMULATORS.filter((s) => s.status === "ACTIVE").map((s) => s.id);
  const rows = await prisma.booking.findMany({
    where: { AND: [blockingWhere(now), { simulatorId: { in: ids } }, { start: { lt: win.close } }, { end: { gt: win.open } }] },
    select: { simulatorId: true, start: true, end: true, name: true, status: true },
  });
  const busy = rows.map((b) => ({ sim: b.simulatorId, start: b.start.toISOString(), end: b.end.toISOString(), label: b.name, kind: b.status === "PENDING" ? "pending" : "booked" }));
  // Przerwa po każdej jeździe (5/10/15 min zależnie od długości, bufferAfter): tu nie da się zacząć kolejnej.
  for (const b of rows) {
    const pad = bufferAfter((b.end.getTime() - b.start.getTime()) / 60_000);
    busy.push({ sim: b.simulatorId, start: b.end.toISOString(), end: new Date(b.end.getTime() + pad * 60_000).toISOString(), label: `Przerwa ${pad} min`, kind: "off" });
  }
  for (const s of await services(now)) {
    const from = s.from ?? now;
    const until = s.until ?? win.close;
    if (from < win.close && until > win.open) busy.push({ sim: s.id, start: (from > win.open ? from : win.open).toISOString(), end: (until < win.close ? until : win.close).toISOString(), label: s.note || (s.from ? "Event" : "Serwis"), kind: "off" });
  }
  return NextResponse.json({ open: win.open.toISOString(), close: win.close.toISOString(), busy });
}
