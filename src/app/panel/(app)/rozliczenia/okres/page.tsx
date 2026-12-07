import Link from "next/link";
import { redirect } from "next/navigation";
import PrintButton from "@/components/panel/PrintButton";
import SettlementDoc from "@/components/panel/SettlementDoc";
import { staffUser } from "@/lib/auth";
import { settlementData } from "@/lib/settlements";
import { addDays, todayWarsaw, warsaw } from "@/lib/time";

export const dynamic = "force-dynamic";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Zestawienie za dowolny okres (tydzień, miesiąc, własne daty). Nie zamyka rozliczenia, tylko pokazuje i drukuje. */
export default async function Page({ searchParams }: { searchParams: { od?: string; do?: string } }) {
  if (!(await staffUser("settlements"))) redirect("/panel");
  const today = todayWarsaw();
  const monthStart = today.slice(0, 8) + "01";
  const prevMonthStart = addDays(monthStart, -1).slice(0, 8) + "01";
  const presets: [string, string, string][] = [
    ["Ostatnie 7 dni", addDays(today, -6), today],
    ["Ostatnie 30 dni", addDays(today, -29), today],
    ["Ten miesiąc", monthStart, today],
    ["Poprzedni miesiąc", prevMonthStart, addDays(monthStart, -1)],
  ];
  const od = searchParams.od && ISO.test(searchParams.od) ? searchParams.od : addDays(today, -6);
  let doo = searchParams.do && ISO.test(searchParams.do) ? searchParams.do : today;
  if (doo < od) doo = od;
  const from = warsaw(od, "00:00");
  const to = warsaw(addDays(doo, 1), "00:00");
  const d = await settlementData(from, to);
  const btn = { height: 40, display: "inline-flex", alignItems: "center" } as const;
  return (
    <>
      <div className="head no-print">
        <Link href="/panel/rozliczenia" className="btn-ghost" style={{ height: 46, display: "inline-flex", alignItems: "center" }}>← Rozliczenia</Link>
        <div className="row"><span className="muted">PDF: Drukuj → Zapisz jako PDF</span><PrintButton /></div>
      </div>
      <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 16 }}>
        {presets.map(([label, a, b]) => (
          <Link key={label} href={`/panel/rozliczenia/okres?od=${a}&do=${b}`} className={a === od && b === doo ? "btn-white" : "btn-ghost"} style={btn}>
            {label}
          </Link>
        ))}
        <form method="get" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <label>Od <input type="date" name="od" defaultValue={od} required /></label>
          <label>do <input type="date" name="do" defaultValue={doo} required /></label>
          <button className="btn-ghost" type="submit" style={btn}>Pokaż</button>
        </form>
      </div>
      <SettlementDoc title="Zestawienie za okres" from={from} to={to} totals={d.totals} paid={d.paid} refunds={d.refunds} sales={d.sales} />
    </>
  );
}
