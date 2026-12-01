import { NextResponse } from "next/server";
import { z } from "zod";
import { SITE } from "@/config/site";
import { currentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/notify";
import { allow } from "@/lib/ratelimit";

// Regulamin § 12: reklamacje i zgłoszenia przez Konto. Trafiają mailem do salonu, kopia do klienta.
const Body = z.object({ booking: z.string().trim().max(40).optional(), message: z.string().trim().min(10).max(3000) });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await allow(`complaint:${u.id}`, 5, 3600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const to = process.env.COMPLAINTS_EMAIL || SITE.email;
  const body = `<p><b>Zgłoszenie z konta</b></p><p>Klient: ${esc(u.name ?? "")} &lt;${esc(u.email)}&gt;${u.phone ? `, ${esc(u.phone)}` : ""}</p>${p.data.booking ? `<p>Rezerwacja: ${esc(p.data.booking)}</p>` : ""}<p style="white-space:pre-wrap">${esc(p.data.message)}</p>`;
  await sendEmail({ to, subject: `Zgłoszenie od klienta: ${u.name ?? u.email}`, html: body });
  await sendEmail({
    to: u.email,
    subject: "Przyjęliśmy Twoje zgłoszenie",
    html: `<p>Dziękujemy, przyjęliśmy zgłoszenie. Odpowiemy w ciągu 14 dni na ten adres e-mail.</p><p style="white-space:pre-wrap;color:#666">${esc(p.data.message)}</p><p>${SITE.salon} · ${SITE.phone ?? ""} · ${SITE.email}</p>`,
  });
  return NextResponse.json({ ok: true });
}
