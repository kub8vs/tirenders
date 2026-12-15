import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GOOGLE_VERIFY, parseGoogleCode } from "@/lib/siteSettings";

// Właściciel wkleja kod weryfikacji Google Search Console (tag HTML).
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u || u.role !== "OWNER") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { google?: string };
  const raw = (body.google ?? "").trim();
  if (!raw) {
    await prisma.siteSetting.deleteMany({ where: { key: GOOGLE_VERIFY } });
  } else {
    const code = parseGoogleCode(raw);
    if (!code) return NextResponse.json({ error: "invalid" }, { status: 400 });
    await prisma.siteSetting.upsert({ where: { key: GOOGLE_VERIFY }, update: { value: code }, create: { key: GOOGLE_VERIFY, value: code } });
  }
  await prisma.auditLog.create({ data: { actor: u.email, action: "settings.google", details: raw ? "Zapisano kod Google" : "Usunięto kod Google" } }).catch(() => null);
  revalidateTag("settings");
  return NextResponse.json({ ok: true });
}
