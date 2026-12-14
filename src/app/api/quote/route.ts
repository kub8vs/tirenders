import { NextResponse } from "next/server";
import { BOOKING, simById } from "@/config/site";
import { quote } from "@/lib/pricing";
import { staffUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const sims = (u.searchParams.get("sims") ?? u.searchParams.get("sim") ?? "").split(",").filter(Boolean);
  const duration = Number(u.searchParams.get("duration"));
  const code = u.searchParams.get("code");
  const day = u.searchParams.get("day");
  if (!sims.length || sims.length > 10 || new Set(sims).size !== sims.length || sims.some((s) => !simById(s)) || !BOOKING.durations.includes(duration as never))
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  // panel=1: kody „tylko w panelu” działają tylko dla zalogowanej obsługi
  const panel = u.searchParams.get("panel") === "1" && !!(await staffUser("calendar").catch(() => null));
  const q = await quote(sims, duration, code, day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null, panel);
  return NextResponse.json({ ...q, codeValid: code ? !!q.code : null });
}
