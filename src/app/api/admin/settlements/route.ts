import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { staffUser } from "@/lib/auth";
import { createSettlement } from "@/lib/settlements";

/** Przycisk w panelu: rozlicz wszystko od ostatniego rozliczenia do teraz. */
export async function POST() {
  const u = await staffUser("settlements");
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const s = await createSettlement(new Date(), { auto: false, by: u.email });
  if (!s) return NextResponse.json({ error: "Od ostatniego rozliczenia nic się nie wydarzyło." }, { status: 400 });
  await audit(u.email, "rozliczenie", { details: s.number });
  return NextResponse.json({ ok: true, id: s.id, number: s.number });
}
