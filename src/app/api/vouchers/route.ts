import { NextResponse } from "next/server";
import { alarm } from "@/lib/alarm";
import { allow, clientIp } from "@/lib/ratelimit";
import { createVoucher, VoucherError } from "@/lib/vouchers";
import { VoucherBody } from "@/lib/voucherSchema";
import { InvoiceBuyer } from "@/lib/invoices";
import { prisma } from "@/lib/db";
import { findDiscount } from "@/lib/pricing";
import { voucherValue } from "@/lib/vouchers";

export const dynamic = "force-dynamic";



// Zakup vouchera na stronie: zapis + link do płatności Tpay.
export async function POST(req: Request) {
  if (!(await allow(`voucher:ip:${clientIp(req)}`, 10, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const p = VoucherBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid", issues: p.error.flatten().fieldErrors }, { status: 400 });
  const inv = p.data.invoice ? InvoiceBuyer.safeParse(p.data.invoice) : null;
  if (inv && !inv.success) return NextResponse.json({ error: "invoice" }, { status: 400 });
  // Kod rabatowy przy zakupie vouchera: zmniejsza cenę, wartość vouchera zostaje pełna.
  let price: number | undefined;
  let note: string | undefined;
  let usedCode: string | null = null;
  if (p.data.discountCode) {
    const c = await findDiscount(p.data.discountCode);
    if (!c) return NextResponse.json({ error: "bad_code" }, { status: 400 });
    let full: number;
    try {
      full = voucherValue(p.data);
    } catch (e) {
      if (e instanceof VoucherError) return NextResponse.json({ error: e.code }, { status: 400 });
      throw e;
    }
    price = Math.max(0, c.percent ? Math.round((full * (100 - c.percent)) / 100) : full - (c.amountOff ?? 0));
    if (price < 100) return NextResponse.json({ error: "free" }, { status: 400 });
    note = `Kod ${c.code}${c.percent ? ` −${c.percent}%` : ""}: ${(price / 100).toFixed(2)} zł zamiast ${(full / 100).toFixed(2)} zł`;
    usedCode = c.code;
  }
  try {
    const { voucher, checkoutUrl } = await createVoucher({ ...p.data, invoice: inv?.data ?? null }, { source: "ONLINE", price, note });
    if (usedCode) await prisma.discountCode.update({ where: { code: usedCode }, data: { uses: { increment: 1 } } }).catch(() => null);
    return NextResponse.json({ id: voucher.id, checkoutUrl });
  } catch (e) {
    if (e instanceof VoucherError) return NextResponse.json({ error: e.code }, { status: e.code === "payments_soon" ? 503 : 400 });
    await alarm("voucher (zakup)", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
