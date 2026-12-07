import { redirect } from "next/navigation";
import { InvoiceAction, InvoiceForm } from "@/components/panel/InvoiceAdmin";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { invoicePdfUrl, invoicesLive, type InvoiceBuyer } from "@/lib/invoices";
import { pln } from "@/lib/pricing";
import { fmtTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await staffUser("invoices"))) redirect("/panel");
  const rows = await prisma.booking.findMany({
    where: { OR: [{ invoiceBuyer: { not: { equals: null } } }, { invoiceNumber: { not: null } }], status: { notIn: ["EXPIRED"] } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  // Grupa = jedna faktura: pokazujemy jeden wiersz na płatność.
  const seen = new Set<string>();
  const list = rows.filter((b) => {
    const k = b.groupId ?? b.code;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const sum = (b: (typeof rows)[number]) => rows.filter((x) => (b.groupId ? x.groupId === b.groupId : x.id === b.id)).reduce((s, x) => s + x.priceGross, 0);
  return (
    <>
      <h1>Faktury</h1>
      <p style={{ color: "var(--muted)", marginBottom: 20, maxWidth: "72ch" }}>
        Gdy klient zaznaczy przy rezerwacji „faktura na firmę”, po zapłacie faktura sama wystawia się w Fakturowni i idzie do niego mailem z PDF. Tu widzisz wszystkie takie faktury, a gdy ktoś poprosi o fakturę później, wystawisz ją po kodzie rezerwacji.
      </p>
      {!invoicesLive() && (
        <p className="err" style={{ marginBottom: 20 }}>Fakturownia nie jest jeszcze podłączona: brakuje adresu konta i kodu API w ustawieniach strony. Do tego czasu zamówienia faktur tylko się zapisują.</p>
      )}
      <h2 style={{ fontSize: 22, margin: "10px 0 14px" }}>Wystaw fakturę do rezerwacji</h2>
      <InvoiceForm />
      <h2 style={{ fontSize: 22, margin: "40px 0 14px" }}>Faktury z rezerwacji</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Rezerwacja</th><th>Firma</th><th>NIP</th><th>Kwota</th><th>Faktura</th><th></th></tr></thead>
          <tbody>
            {list.map((b) => {
              const buyer = b.invoiceBuyer as InvoiceBuyer | null;
              const paid = ["PAID", "COMPLETED", "NO_SHOW"].includes(b.status) && !!b.paidAt;
              return (
                <tr key={b.id}>
                  <td>{b.groupId ?? b.code}<br /><span style={{ color: "var(--muted)", fontSize: 12 }}>{b.start.toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })} {fmtTime(b.start)}</span></td>
                  <td>{buyer?.company ?? "–"}</td>
                  <td>{buyer?.nip ?? "–"}</td>
                  <td>{pln(sum(b))}</td>
                  <td>
                    {b.invoiceNumber && b.invoiceToken ? <a href={invoicePdfUrl(b.invoiceToken)} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{b.invoiceNumber}</a> : paid ? "Nie wystawiona" : "Czeka na płatność"}
                    {b.invoiceError && <div className="err" style={{ fontSize: 12, maxWidth: 320 }}>{b.invoiceError}</div>}
                    {["REFUNDED", "CANCELLED"].includes(b.status) && b.invoiceNumber && <div className="err" style={{ fontSize: 12 }}>Zwrot: zrób korektę w Fakturowni</div>}
                  </td>
                  <td>
                    {b.invoiceNumber ? <InvoiceAction code={b.code} action="resend" label="Wyślij ponownie" /> : paid ? <InvoiceAction code={b.code} action="issue" label="Wystaw" /> : null}
                  </td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={6} style={{ color: "var(--muted)" }}>Na razie nikt nie zamówił faktury.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
