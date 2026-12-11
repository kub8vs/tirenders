import type { Booking, Sale } from "@prisma/client";
import { SITE, simById } from "@/config/site";
import { pln } from "@/lib/pricing";
import type { SettlementTotals } from "@/lib/settlements";

const dt = (d: Date | null) => (d ? d.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const day = (d: Date) => d.toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" });

/** Dokument rozliczenia (ekran i wydruk A4). */
export default function SettlementDoc({ title, from, to, totals: t, paid, refunds, sales, created }: { title: string; from: Date; to: Date; totals: SettlementTotals; paid: Booking[]; refunds: Booking[]; sales: Sale[]; created?: string }) {
  // `to` to początek następnego okresu: na dokumencie pokazujemy ostatni dzień włącznie.
  const last = new Date(to.getTime() - 1);
  return (
    <article className="settle">
      <header className="settle-head">
        <div>
          <div className="settle-kicker">2Real Simracing · SDRC sp. z o.o. · ul. Postępu 11, Warszawa</div>
          <h2>{title}</h2>
          <p>Okres: {day(from)} – {day(last)}{created ? ` · ${created}` : ""}</p>
        </div>
        <div className="settle-total"><span>Razem brutto</span><b>{pln(t.totalGross)}</b></div>
      </header>
      <table className="settle-sum">
        <tbody>
          <tr><th>Rezerwacje opłacone ({t.bookings})</th><td>{pln(t.bookingsGross)}</td></tr>
          {t.adjustGross !== 0 && <tr><th>Korekty ceny w salonie</th><td>{pln(t.adjustGross)}</td></tr>}
          <tr><th>Zwroty</th><td>{t.refundsGross ? `− ${pln(t.refundsGross)}` : pln(0)}</td></tr>
          <tr><th>Sprzedaż w salonie (sklep)</th><td>{pln(t.salesGross)}</td></tr>
          <tr className="strong"><th>Razem brutto</th><td>{pln(t.totalGross)}</td></tr>
          <tr><th>Netto / VAT {SITE.vatRate}%</th><td>{pln(t.net)} / {pln(t.vat)}</td></tr>
          <tr><th>W tym z fakturą na firmę</th><td>{pln(t.invoicedGross)}</td></tr>
          <tr><th>W tym osoby prywatne (bez faktury)</th><td>{pln(t.privateGross)}</td></tr>
        </tbody>
      </table>
      <div className="settle-cols">
        <section>
          <h3>Metody płatności</h3>
          <table><tbody>{t.byMethod.map((m) => <tr key={m.method}><th>{m.method} ({m.count})</th><td>{pln(m.gross)}</td></tr>)}{!t.byMethod.length && <tr><td>Brak</td></tr>}</tbody></table>
        </section>
        <section>
          <h3>Stanowiska</h3>
          <table><tbody>{t.bySim.map((m) => <tr key={m.sim}><th>{m.sim} ({m.count})</th><td>{pln(m.gross)}</td></tr>)}{!t.bySim.length && <tr><td>Brak</td></tr>}</tbody></table>
        </section>
      </div>
      {!!t.invoices.length && (
        <section>
          <h3>Faktury na firmy ({t.invoices.length})</h3>
          <table><thead><tr><th>Numer</th><th>Firma</th><th>NIP</th><th>Brutto</th></tr></thead><tbody>{t.invoices.map((i) => <tr key={i.number}><td>{i.number}</td><td>{i.company}</td><td>{i.nip}</td><td>{pln(i.gross)}</td></tr>)}</tbody></table>
        </section>
      )}
      <section>
        <h3>Rezerwacje opłacone ({paid.length})</h3>
        <table className="settle-list">
          <thead><tr><th>Zapłacono</th><th>Kod</th><th>Klient</th><th>Stanowisko</th><th>Metoda</th><th>Faktura</th><th>Brutto</th></tr></thead>
          <tbody>
            {paid.map((b) => (
              <tr key={b.id}><td>{dt(b.paidAt)}</td><td>{b.code}</td><td>{b.name}</td><td>{simById(b.simulatorId)?.name} · {b.durationMin} min</td><td>{b.paymentProvider === "onsite" ? "Na miejscu" : b.paymentMethod ?? "Tpay"}</td><td>{b.invoiceNumber ?? ""}</td><td>{pln(b.priceGross)}</td></tr>
            ))}
            {!paid.length && <tr><td colSpan={7}>Brak</td></tr>}
          </tbody>
        </table>
      </section>
      {!!refunds.length && (
        <section>
          <h3>Zwroty ({refunds.length})</h3>
          <table className="settle-list"><thead><tr><th>Data</th><th>Kod</th><th>Klient</th><th>Faktura</th><th>Kwota</th></tr></thead><tbody>{refunds.map((b) => <tr key={b.id}><td>{dt(b.cancelledAt)}</td><td>{b.code}</td><td>{b.name}</td><td>{b.invoiceNumber ? `${b.invoiceNumber} (zrób korektę)` : ""}</td><td>− {pln(b.refundAmount)}</td></tr>)}</tbody></table>
        </section>
      )}
      {!!sales.length && (
        <section>
          <h3>Sprzedaż w salonie ({sales.length})</h3>
          <table className="settle-list"><thead><tr><th>Data</th><th>Produkt</th><th>Ilość</th><th>Metoda</th><th>Brutto</th></tr></thead><tbody>{sales.map((s) => <tr key={s.id}><td>{dt(s.createdAt)}</td><td>{s.product}</td><td>{s.qty}</td><td>{s.method}</td><td>{pln(s.amount)}</td></tr>)}</tbody></table>
        </section>
      )}
    </article>
  );
}
