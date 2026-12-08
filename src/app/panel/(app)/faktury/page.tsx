import { redirect } from "next/navigation";
import { InvoiceAction, InvoiceForm } from "@/components/panel/InvoiceAdmin";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { invoicePdfUrl, invoicesLive, receiptsLive, type InvoiceBuyer } from "@/lib/invoices";
import { pln } from "@/lib/pricing";
import { fmtTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await staffUser("invoices"))) redirect("/panel");
  const rows = await prisma.booking.findMany({
    where: { invoiceBuyer: { not: { equals: null } }, status: { notIn: ["EXPIRED"] } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const receipts = await prisma.booking.findMany({
    where: { invoiceBuyer: { equals: Prisma.DbNull }, invoiceId: { not: null } },
    orderBy: { paidAt: "desc" },
    take: 100,
  });
  const seenR = new Set<string>();
  const rlist = receipts.filter((b) => (seenR.has(b.invoiceId!) ? false : (seenR.add(b.invoiceId!), true)));
  const pending = rlist.filter((b) => !b.fiscalAt && !["REFUNDED", "CANCELLED"].includes(b.status)).length;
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
      <h2 style={{ fontSize: 22, margin: "40px 0 14px" }}>Paragony (osoby prywatne)</h2>
      <p style={{ color: "var(--muted)", marginBottom: 14, maxWidth: "72ch" }}>
        {receiptsLive()
          ? process.env.FAKTUROWNIA_KOLEJKA === "1"
            ? "Po każdej płatności paragon powstaje w Fakturowni i idzie do klienta mailem. Na drukarkę fiskalną strona wysyła go sama co 5 minut w godzinach pracy salonu, gdy działa komputer z Paragony.pl."
            : "Po każdej płatności paragon powstaje w Fakturowni i idzie do klienta mailem. Na drukarkę wysyła go sama Fakturownia (automatyczna fiskalizacja), gdy działa komputer z Paragony.pl. Status druku sprawdzisz w Fakturowni."
          : "Paragony są jeszcze wyłączone. Włączymy je, gdy drukarka fiskalna zostanie podpięta w Fakturowni."}
      </p>
      {receiptsLive() && process.env.FAKTUROWNIA_KOLEJKA === "1" && (
        <p style={{ marginBottom: 14 }}>
          Czeka na drukarkę: <b>{pending}</b> <InvoiceAction code="ALL0" action="fiscal" label="Wydrukuj zaległe teraz" />
        </p>
      )}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Rezerwacja</th><th>Klient</th><th>Kwota</th><th>Paragon</th><th>Drukarka</th></tr></thead>
          <tbody>
            {rlist.map((b) => (
              <tr key={b.id}>
                <td>{b.groupId ?? b.code}</td>
                <td>{b.name}</td>
                <td>{pln(receipts.filter((x) => x.invoiceId === b.invoiceId).reduce((s, x) => s + x.priceGross, 0))}</td>
                <td>{b.invoiceToken ? <a href={invoicePdfUrl(b.invoiceToken)} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{b.invoiceNumber}</a> : b.invoiceNumber}</td>
                <td style={{ fontSize: 13 }}>
                  {b.fiscalAt ? <span className="ok">Zafiskalizowany</span> : b.fiscalSentAt ? "Wysłany do drukarki" : process.env.FAKTUROWNIA_KOLEJKA === "1" ? <span className="err">Czeka</span> : "W Fakturowni"}
                  {["REFUNDED", "CANCELLED"].includes(b.status) && <div className="err" style={{ fontSize: 12 }}>Zwrot: zrób korektę w Fakturowni</div>}
                  {!b.fiscalAt && b.fiscalNote && <div style={{ fontSize: 11, color: "var(--muted)", maxWidth: 320 }}>{b.fiscalNote.slice(0, 160)}</div>}
                </td>
              </tr>
            ))}
            {!rlist.length && <tr><td colSpan={5} style={{ color: "var(--muted)" }}>Na razie brak paragonów.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
