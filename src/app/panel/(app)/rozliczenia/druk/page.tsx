import Link from "next/link";
import { redirect } from "next/navigation";
import PrintButton from "@/components/panel/PrintButton";
import SettlementDoc from "@/components/panel/SettlementDoc";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { settlementData, type SettlementTotals } from "@/lib/settlements";

export const dynamic = "force-dynamic";

/** Wszystkie rozliczenia w jednym dokumencie do druku (każde od nowej strony). */
export default async function Page() {
  if (!(await staffUser("settlements"))) redirect("/panel");
  const list = await prisma.settlement.findMany({ orderBy: { from: "asc" } });
  const docs = await Promise.all(list.map(async (s) => ({ s, d: await settlementData(s.from, s.to) })));
  return (
    <>
      <div className="head no-print">
        <Link href="/panel/rozliczenia" className="btn-ghost" style={{ height: 46, display: "inline-flex", alignItems: "center" }}>← Rozliczenia</Link>
        <div className="row"><span className="muted">{list.length} rozliczeń · Drukuj → Zapisz jako PDF</span><PrintButton /></div>
      </div>
      {docs.map(({ s, d }) => (
        <SettlementDoc key={s.id} title={`Rozliczenie ${s.number}`} from={s.from} to={s.to} totals={s.totals as SettlementTotals} paid={d.paid} refunds={d.refunds} sales={d.sales} />
      ))}
    </>
  );
}
