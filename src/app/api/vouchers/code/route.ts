import { NextResponse } from "next/server";
import { findDiscount } from "@/lib/pricing";
import { allow, clientIp } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

// Sprawdzenie kodu rabatowego przy zakupie vouchera na stronie (kody „tylko w panelu” nie działają).
export async function GET(req: Request) {
  if (!(await allow(`vcode:ip:${clientIp(req)}`, 30, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const c = await findDiscount(code.slice(0, 40));
  if (!c) return NextResponse.json({ valid: false });
  return NextResponse.json({ valid: true, code: c.code, percent: c.percent ?? null, amountOff: c.amountOff ?? null });
}
