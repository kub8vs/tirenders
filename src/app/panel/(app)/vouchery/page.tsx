import { redirect } from "next/navigation";
import VouchersAdmin from "@/components/panel/VouchersAdmin";
import { PRICES, SIMULATORS, VOUCHER } from "@/config/site";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { issueMissingVoucherDocs } from "@/lib/invoices";
import { syncVoucher, voucherTitle } from "@/lib/vouchers";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { q?: string } }) {
  const me = await staffUser("vouchers");
  if (!me) redirect("/panel");
  const q = (searchParams.q ?? "").trim();
  // Przy wejściu do zakładki: dociągamy płatności z Tpay i wystawiamy brakujące paragony/faktury.
  const pending = await prisma.voucher.findMany({ where: { status: "PENDING", paymentRef: { not: null }, createdAt: { gte: new Date(Date.now() - 7 * 864e5) } }, take: 10 });
  for (const p of pending) await syncVoucher(p).catch(() => null);
  await issueMissingVoucherDocs(voucherTitle).catch(() => 0);
  const list = await prisma.voucher.findMany({
    where: {
      status: { not: "PENDING" },
      ...(q ? { OR: [{ code: { contains: q.toUpperCase() } }, { recipient: { contains: q, mode: "insensitive" } }, { buyerName: { contains: q, mode: "insensitive" } }, { buyerEmail: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { uses: { orderBy: { createdAt: "asc" } } },
  });
  const now = new Date();
  const codes = (await prisma.discountCode.findMany({ where: { active: true } }))
    .filter((c) => (!c.validFrom || c.validFrom <= now) && (!c.validTo || c.validTo >= now) && (c.maxUses == null || c.uses < c.maxUses))
    .map((c) => ({ code: c.code, percent: c.percent, amountOff: c.amountOff }));
  const sold = await prisma.voucher.aggregate({ where: { status: { in: ["ACTIVE", "USED"] } }, _sum: { price: true, balance: true }, _count: true });
  const sims = SIMULATORS.filter((s) => s.status === "ACTIVE").map((s) => ({ id: s.id, name: s.name, prices: Object.fromEntries(Object.entries(PRICES[s.priceGroup]).map(([d, p]) => [d, Math.round(Number(p) * 100)])) as Record<number, number> }));
  return (
    <>
      <h1>Vouchery</h1>
      <VouchersAdmin
        owner={me.role === "OWNER"}
        q={q}
        sims={sims}
        amounts={VOUCHER.amounts}
        fee={VOUCHER.salonFee}
        codes={codes}
        stats={{ count: sold._count, price: sold._sum.price ?? 0, balance: sold._sum.balance ?? 0 }}
        list={list.map((v) => ({
          id: v.id,
          code: v.code,
          title: voucherTitle(v),
          recipient: v.recipient,
          message: v.message,
          buyer: v.buyerName,
          email: v.buyerEmail.endsWith(".invalid") ? "" : v.buyerEmail,
          phone: v.buyerPhone ?? "",
          price: v.price,
          doc: v.invoiceNumber,
          docError: v.invoiceError,
          value: v.value,
          balance: v.balance,
          kind: v.kind,
          status: v.status,
          source: v.source,
          created: v.createdAt.toISOString(),
          validUntil: v.validUntil.toISOString(),
          uses: v.uses.map((u) => ({ amount: u.amount, note: u.note ?? "", at: u.createdAt.toISOString() })),
        }))}
      />
    </>
  );
}
