import { alarm } from "@/lib/alarm";
import { markPaid } from "@/lib/bookings";
import { prisma } from "@/lib/db";
import { notificationValid, paymentStatus } from "@/lib/payments";
import { voucherPaid } from "@/lib/vouchers";

export const dynamic = "force-dynamic";

// Powiadomienie Tpay po opłaceniu transakcji (POST, formularz). Tpay ponawia je, dopóki nie odpowiemy „TRUE”.
// Sprawdzamy podpis md5 z kodem bezpieczeństwa, a status i tak potwierdzamy w API Tpay.
export async function POST(req: Request) {
  const f = Object.fromEntries((await req.formData()).entries()) as Record<string, string>;
  if (!notificationValid(f)) {
    await alarm("płatność Tpay (zły podpis powiadomienia, sprawdź TPAY_SECURITY_CODE)", new Error(`tr_id=${f.tr_id ?? ""} crc=${f.tr_crc ?? ""}`));
    return new Response("FALSE - signature", { status: 400 });
  }
  try {
    if (f.tr_status?.toUpperCase() === "TRUE" && f.tr_crc?.startsWith("V:")) {
      // Voucher podarunkowy
      const v = await prisma.voucher.findUnique({ where: { id: f.tr_crc.slice(2) } });
      if (v?.paymentRef && v.status === "PENDING") {
        const st = await paymentStatus(v.paymentRef);
        if (!st) throw new Error(`Nie udało się sprawdzić transakcji ${v.paymentRef}`);
        if (st.paid) await voucherPaid(v.id, { provider: "tpay", ref: v.paymentRef, method: st.method });
      }
    } else if (f.tr_status?.toUpperCase() === "TRUE") {
      const b = await prisma.booking.findUnique({ where: { id: f.tr_crc } });
      if (b?.paymentRef) {
        const st = await paymentStatus(b.paymentRef);
        // Nie udało się sprawdzić statusu w Tpay: odpowiadamy błędem, żeby Tpay przysłał powiadomienie jeszcze raz.
        if (!st) throw new Error(`Nie udało się sprawdzić transakcji ${b.paymentRef}`);
        if (st.paid) await markPaid(b.id, { provider: "tpay", ref: b.paymentRef, method: st.method });
      }
    }
    return new Response("TRUE", { headers: { "Content-Type": "text/plain" } });
  } catch (e) {
    // Bez „TRUE” Tpay spróbuje ponownie za minutę.
    await alarm("płatność Tpay (powiadomienie)", e);
    return new Response("FALSE", { status: 500 });
  }
}
