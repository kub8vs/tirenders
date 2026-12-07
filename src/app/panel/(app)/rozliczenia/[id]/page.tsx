import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PrintButton from "@/components/panel/PrintButton";
import SettlementDoc from "@/components/panel/SettlementDoc";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { settlementData, type SettlementTotals } from "@/lib/settlements";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: { id: string } }) {
  if (!(await staffUser("settlements"))) redirect("/panel");
  const s = await prisma.settlement.findUnique({ where: { id: params.id } });
  if (!s) notFound();
  const d = await settlementData(s.from, s.to);
  return (
    <>
      <div className="head no-print">
        <Link href="/panel/rozliczenia" className="btn-ghost" style={{ height: 46, display: "inline-flex", alignItems: "center" }}>← Rozliczenia</Link>
        <div className="row"><span className="muted">PDF: Drukuj → Zapisz jako PDF</span><PrintButton /></div>
      </div>
      <SettlementDoc title={`Rozliczenie ${s.number}`} from={s.from} to={s.to} totals={s.totals as SettlementTotals} paid={d.paid} refunds={d.refunds} sales={d.sales} created={`zamknięte ${s.createdAt.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}${s.auto ? " automatycznie" : ` przez ${s.createdBy}`}`} />
    </>
  );
}
