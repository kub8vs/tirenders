import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { PANEL_ROLES } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/notify";
import { allow, clientIp } from "@/lib/ratelimit";
import { appUrl, resetEmail } from "@/lib/templates";
import { randomToken } from "@/lib/tokens";

// „Zapomniałem hasła” dla klientów: 1) prośba o link (email), 2) ustawienie nowego hasła (token + password).
const Ask = z.object({ email: z.string().email().max(160), lang: z.enum(["pl", "en"]).default("pl") });
const Set = z.object({ token: z.string().min(10).max(100), password: z.string().min(8).max(200) });

export async function POST(req: Request) {
  if (!(await allow(`reset:ip:${clientIp(req)}`, 10, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const set = Set.safeParse(body);
  if (set.success) {
    const t = await prisma.magicToken.findUnique({ where: { token: set.data.token } });
    if (!t || t.purpose !== "reset" || t.usedAt || t.expiresAt < new Date()) return NextResponse.json({ error: "expired" }, { status: 410 });
    const u = await prisma.user.findUnique({ where: { email: t.email } });
    if (!u) return NextResponse.json({ error: "expired" }, { status: 410 });
    // Konta panelu mają wymóg 10 znaków.
    if ((PANEL_ROLES as readonly string[]).includes(u.role) && set.data.password.length < 10) return NextResponse.json({ error: "weak" }, { status: 400 });
    const used = await prisma.magicToken.updateMany({ where: { token: t.token, usedAt: null }, data: { usedAt: new Date() } });
    if (!used.count) return NextResponse.json({ error: "expired" }, { status: 410 });
    await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(set.data.password, 12) } });
    return NextResponse.json({ ok: true, email: u.email });
  }
  const ask = Ask.safeParse(body);
  if (!ask.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const email = ask.data.email.trim().toLowerCase();
  const recent = await prisma.magicToken.count({ where: { email, createdAt: { gt: new Date(Date.now() - 15 * 60_000) } } });
  if (recent >= 5) return NextResponse.json({ error: "rate" }, { status: 429 });
  const u = await prisma.user.findUnique({ where: { email } });
  let dev: string | undefined;
  // Zawsze odpowiadamy tak samo, żeby nie dało się sprawdzić, czy ktoś ma konto.
  if (u) {
    const token = randomToken();
    await prisma.magicToken.create({ data: { token, email, purpose: "reset", expiresAt: new Date(Date.now() + 60 * 60_000) } });
    const url = `${appUrl()}/konto/haslo?token=${token}`;
    await sendEmail({ to: email, ...resetEmail(url, ask.data.lang) });
    if (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production") dev = url;
  }
  return NextResponse.json({ ok: true, dev });
}
