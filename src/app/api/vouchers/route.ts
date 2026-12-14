import { NextResponse } from "next/server";
import { alarm } from "@/lib/alarm";
import { allow, clientIp } from "@/lib/ratelimit";
import { createVoucher, VoucherError } from "@/lib/vouchers";
import { VoucherBody } from "@/lib/voucherSchema";

export const dynamic = "force-dynamic";



// Zakup vouchera na stronie: zapis + link do płatności Tpay.
export async function POST(req: Request) {
  if (!(await allow(`voucher:ip:${clientIp(req)}`, 10, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const p = VoucherBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid", issues: p.error.flatten().fieldErrors }, { status: 400 });
  try {
    const { voucher, checkoutUrl } = await createVoucher(p.data, { source: "ONLINE" });
    return NextResponse.json({ id: voucher.id, checkoutUrl });
  } catch (e) {
    if (e instanceof VoucherError) return NextResponse.json({ error: e.code }, { status: e.code === "payments_soon" ? 503 : 400 });
    await alarm("voucher (zakup)", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
