import Link from "next/link";
import { redirect } from "next/navigation";
import SettleButton from "@/components/panel/SettleButton";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { pln } from "@/lib/pricing";
import { nextFrom, settlementData, type SettlementTotals } from "@/lib/settlements";

export const dynamic = "force-dynamic";

const day = (d: Date) => d.toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "short", year: "numeric" });

export default async function Page() {
  if (!(await staffUser("settlements"))) redirect("/panel");
  const from = await nextFrom();
  const now = new Date();
  const open = await settlementData(from, now);
  const list = await prisma.settlement.findMany({ orderBy: { to: "desc" } });
  return (
    <>
      <div className="head">
        <h1>Rozliczenia</h1>
        <div className="row">
          <Link className="btn-ghost" href="/panel/rozliczenia/okres" style={{ height: 46, display: "inline-flex", alignItems: "center" }}>Wybierz okres</Link>
          {!!list.length && <Link className="btn-ghost" href="/panel/rozliczenia/druk" style={{ height: 46, display: "inline-flex", alignItems: "center" }}>PDF wszystkich</Link>}
          <SettleButton />
        </div>
      </div>
      <p style={{ color: "var(--muted)", marginBottom: 20, maxWidth: "72ch" }}>
        Rozliczenie zbiera wszystkie pieniądze od poprzedniego rozliczenia: opłacone rezerwacje, zwroty, sprzedaż w salonie i faktury na firmy. Samo robi się 1. dnia każdego miesiąca i przychodzi mailem. Przycisk „Rozlicz do teraz” zamyka okres wcześniej, np. 15 stycznia, a następne rozliczenie zacznie się od tej chwili.
      </p>
      <h2 style={{ fontSize: 22, margin: "10px 0 14px" }}>Od ostatniego rozliczenia ({day(from)} – dziś)</h2>
      <div className="kpis" style={{ marginBottom: 30 }}>
        <div className="kpi glass"><span>Razem brutto</span><b>{pln(open.totals.totalGross)}</b></div>
        <div className="kpi glass"><span>Rezerwacje</span><b>{open.totals.bookings}</b></div>
        <div className="kpi glass"><span>Zwroty</span><b>{pln(open.totals.refundsGross)}</b></div>
        <div className="kpi glass"><span>Faktury na firmy</span><b>{open.totals.invoices.length}</b></div>
      </div>
      <h2 style={{ fontSize: 22, margin: "10px 0 14px" }}>Zamknięte rozliczenia</h2>
      <table>
        <thead><tr><th>Numer</th><th>Okres</th><th>Rezerwacje</th><th>Brutto</th><th>Jak</th><th></th></tr></thead>
        <tbody>
          {list.map((s) => {
            const t = s.totals as SettlementTotals;
            return (
              <tr key={s.id}>
                <td>{s.number}</td>
                <td>{day(s.from)} – {day(new Date(s.to.getTime() - 1))}</td>
                <td>{t.bookings}</td>
                <td>{pln(t.totalGross)}</td>
                <td>{s.auto ? "Automatycznie" : s.createdBy ?? "Ręcznie"}</td>
                <td><Link href={`/panel/rozliczenia/${s.id}`} style={{ textDecoration: "underline" }}>Otwórz / PDF</Link></td>
              </tr>
            );
          })}
          {!list.length && <tr><td colSpan={6} style={{ color: "var(--muted)" }}>Jeszcze nie ma zamkniętych rozliczeń. Pierwsze zrobi się samo 1 stycznia.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
