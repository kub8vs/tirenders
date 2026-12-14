import { NextResponse } from "next/server";
import { z } from "zod";
import { VoucherBody } from "@/lib/voucherSchema";
import { audit } from "@/lib/audit";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createVoucher, sendVoucher, VoucherError } from "@/lib/vouchers";

export const dynamic = "force-dynamic";

const Act = z.object({ action: z.enum(["resend", "cancel", "printed"]), id: z.string() });

// Panel: voucher sprzedany w salonie (zapłacony na miejscu) i obsługa istniejących.
export async function POST(req: Request) {
  const me = await staffUser("vouchers");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (body?.action === "create") {
    const p = VoucherBody.omit({ terms: true }).extend({ buyerEmail: z.union([z.string().trim().email().max(160), z.literal("")]) }).safeParse(body);
    if (!p.success) return NextResponse.json({ error: "invalid", issues: p.error.flatten().fieldErrors }, { status: 400 });
    try {
      const d = p.data;
      const { voucher } = await createVoucher({ ...d, buyerEmail: d.buyerEmail || `salon-${Date.now().toString(36)}@brak-maila.invalid` }, { source: "SALON", createdBy: me.email, paidOnSite: true });
      await audit(me.email, "Voucher sprzedany w salonie", { details: `${voucher.code} dla ${voucher.recipient}, ${(voucher.price / 100).toFixed(2)} zł` });
      return NextResponse.json({ ok: true, id: voucher.id, code: voucher.code });
    } catch (e) {
      if (e instanceof VoucherError) return NextResponse.json({ error: e.code }, { status: 400 });
      throw e;
    }
  }
  const a = Act.safeParse(body);
  if (!a.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const v = await prisma.voucher.findUnique({ where: { id: a.data.id } });
  if (!v) return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (a.data.action === "resend") {
    if (v.status === "PENDING" || v.buyerEmail.endsWith(".invalid")) return NextResponse.json({ error: "no_email" }, { status: 400 });
    await sendVoucher(v);
    await audit(me.email, "Voucher wysłany ponownie", { details: v.code });
  } else if (a.data.action === "printed") {
    await prisma.voucher.update({ where: { id: v.id }, data: { printedAt: v.printedAt ? null : new Date() } });
  } else {
    if (me.role !== "OWNER") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    await prisma.voucher.update({ where: { id: v.id }, data: { status: "CANCELLED" } });
    await audit(me.email, "Voucher unieważniony", { details: `${v.code} dla ${v.recipient}` });
  }
  return NextResponse.json({ ok: true });
}
