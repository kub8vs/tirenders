import type { Booking } from "@prisma/client";
import { z } from "zod";
import { simById } from "@/config/site";
import { prisma } from "./db";

// Faktury VAT przez Fakturownię (konto klienta). Zmienne w Vercel:
// FAKTUROWNIA_DOMAIN (np. 2realsimracing.fakturownia.pl), FAKTUROWNIA_API_TOKEN
// (Fakturownia → Ustawienia → Ustawienia konta → Integracja → Kod autoryzacyjny API),
// opcjonalnie FAKTUROWNIA_VAT (domyślnie 23).

export const invoicesLive = () => !!(process.env.FAKTUROWNIA_DOMAIN && process.env.FAKTUROWNIA_API_TOKEN);
const host = () => {
  const d = (process.env.FAKTUROWNIA_DOMAIN ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(d) ? d : `https://${d}`;
};

/** Suma kontrolna polskiego NIP. */
export function nipValid(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 10) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = w.reduce((s, x, i) => s + x * Number(d[i]), 0) % 11;
  return sum !== 10 && sum === Number(d[9]);
}

export const InvoiceBuyer = z.object({
  nip: z.string().trim().refine(nipValid, "nip"),
  company: z.string().trim().min(2).max(160),
  street: z.string().trim().min(2).max(120),
  postCode: z.string().trim().regex(/^\d{2}-?\d{3}$/),
  city: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
});
export type InvoiceBuyer = z.infer<typeof InvoiceBuyer>;

async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(`${host()}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${process.env.FAKTUROWNIA_API_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const d = (await r.json().catch(() => ({}))) as T;
  if (!r.ok) throw new Error(`Fakturownia ${path} ${r.status}: ${JSON.stringify(d).slice(0, 300)}`);
  return d;
}

export const invoicePdfUrl = (token: string) => `${host()}/invoice/${token}.pdf`;

const day = (d: Date) => new Date(d.getTime() + 60 * 60_000).toISOString().slice(0, 10); // dzień w Polsce (wystarczy z dokładnością do strefy zimowej)
const METHOD: Record<string, string> = { blik: "BLIK", card: "card", gpay: "Google Pay", apay: "Apple Pay", ONSITE: "card" };

/** Rezerwacje z tej samej płatności (grupa stanowisk) albo pojedyncza. */
async function sameOrder(b: Booking) {
  return b.groupId ? prisma.booking.findMany({ where: { groupId: b.groupId }, orderBy: { createdAt: "asc" } }) : [b];
}

/**
 * Wystawia fakturę (opłaconą) za rezerwację albo całą grupę i wysyła ją mailem z PDF.
 * Idempotentne: druga próba dla tej samej grupy nic nie robi (oid_unique w Fakturowni też to pilnuje).
 */
export async function issueInvoice(b: Booking, buyerOverride?: InvoiceBuyer) {
  const list = (await sameOrder(b)).filter((x) => ["PAID", "COMPLETED"].includes(x.status) || (x.status === "NO_SHOW" && x.paidAt));
  const lead = list[0] ?? b;
  if (lead.invoiceNumber) return { number: lead.invoiceNumber, token: lead.invoiceToken };
  const ids = (list.length ? list : [b]).map((x) => x.id);
  const parsed = InvoiceBuyer.safeParse(buyerOverride ?? lead.invoiceBuyer);
  if (!parsed.success) {
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceError: "Błędne dane firmy (NIP albo adres). Popraw je w formularzu wyżej i wystaw ręcznie." } });
    throw new Error("Błędne dane do faktury");
  }
  const buyer = parsed.data;
  if (buyerOverride) await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceBuyer: buyerOverride } });
  if (!list.length) throw new Error("Rezerwacja nie jest opłacona");
  if (!invoicesLive()) throw new Error("Brak kluczy Fakturowni (FAKTUROWNIA_DOMAIN, FAKTUROWNIA_API_TOKEN)");

  const vat = Number(process.env.FAKTUROWNIA_VAT ?? 23);
  const paidAt = lead.paidAt ?? new Date();
  const total = list.reduce((s, x) => s + x.priceGross, 0);
  const email = buyer.email || lead.email;
  const postCode = buyer.postCode.includes("-") ? buyer.postCode : `${buyer.postCode.slice(0, 2)}-${buyer.postCode.slice(2)}`;
  try {
    const inv = await api<{ id: number; number: string; token: string }>("/invoices.json", {
      invoice: {
        kind: "vat",
        issue_date: day(new Date()),
        sell_date: day(paidAt),
        place: "Warszawa",
        buyer_name: buyer.company,
        buyer_tax_no: buyer.nip.replace(/\D/g, ""),
        buyer_street: buyer.street,
        buyer_post_code: postCode,
        buyer_city: buyer.city,
        buyer_country: "PL",
        buyer_email: email,
        buyer_person: "",
        payment_type: METHOD[lead.paymentMethod ?? ""] ?? "Tpay",
        status: "paid",
        paid: (total / 100).toFixed(2),
        paid_date: day(paidAt),
        payment_to_kind: "off",
        oid: lead.groupId ?? lead.code,
        oid_unique: "yes",
        description: `Rezerwacja ${lead.groupId ?? lead.code}`,
        positions: list.map((x) => ({
          name: `Jazda na symulatorze ${simById(x.simulatorId)?.name ?? ""}, ${x.durationMin} min, ${x.start.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" })} (kod ${x.code})`.replace(/\s+,/g, ","),
          quantity: 1,
          total_price_gross: (x.priceGross / 100).toFixed(2),
          tax: vat,
        })),
      },
    });
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceId: String(inv.id), invoiceNumber: inv.number, invoiceToken: inv.token, invoiceError: null } });
    await api(`/invoices/${inv.id}/send_by_email.json?email_to=${encodeURIComponent(email)}&email_pdf=true`, {}).catch(async (e) => {
      await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceError: `Wystawiona, ale mail nie poszedł: ${String(e).slice(0, 200)}` } });
    });
    return { number: inv.number, token: inv.token };
  } catch (e) {
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceError: String(e).slice(0, 300) } });
    throw e;
  }
}

/** Paragony dla osób prywatnych włączamy osobno (FAKTUROWNIA_PARAGONY=1), dopiero gdy drukarka fiskalna jest podpięta w Fakturowni. */
export const receiptsLive = () => invoicesLive() && process.env.FAKTUROWNIA_PARAGONY === "1";

/**
 * Paragon w Fakturowni za opłaconą rezerwację osoby prywatnej. Fakturownia sama wysyła go do drukarki fiskalnej
 * (Ustawienia konta → automatyczna fiskalizacja paragonów z API) albo jako e-paragon na maila klienta.
 * Idempotentne jak faktura: oid_unique na numerze zamówienia.
 */
export async function issueReceipt(b: Booking) {
  const list = (await sameOrder(b)).filter((x) => ["PAID", "COMPLETED"].includes(x.status) || (x.status === "NO_SHOW" && x.paidAt));
  const lead = list[0] ?? b;
  if (lead.invoiceNumber || !list.length) return null;
  const ids = list.map((x) => x.id);
  const vat = Number(process.env.FAKTUROWNIA_VAT ?? 23);
  const paidAt = lead.paidAt ?? new Date();
  const total = list.reduce((s, x) => s + x.priceGross, 0);
  try {
    const r = await api<{ id: number; number: string; token: string }>("/invoices.json", {
      invoice: {
        kind: "receipt",
        issue_date: day(new Date()),
        sell_date: day(paidAt),
        place: "Warszawa",
        buyer_name: lead.name,
        buyer_email: lead.email,
        payment_type: METHOD[lead.paymentMethod ?? ""] ?? "Tpay",
        status: "paid",
        paid: (total / 100).toFixed(2),
        paid_date: day(paidAt),
        payment_to_kind: "off",
        oid: `P-${lead.groupId ?? lead.code}`,
        oid_unique: "yes",
        positions: list.map((x) => ({
          name: `Jazda na symulatorze ${simById(x.simulatorId)?.name ?? ""} ${x.durationMin} min`.replace(/\s+/g, " "),
          quantity: 1,
          total_price_gross: (x.priceGross / 100).toFixed(2),
          tax: vat,
        })),
      },
    });
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceId: String(r.id), invoiceNumber: r.number, invoiceToken: r.token, invoiceError: null } });
    return { number: r.number };
  } catch (e) {
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceError: `Paragon: ${String(e).slice(0, 280)}` } });
    throw e;
  }
}

/** Ponowna wysyłka już wystawionej faktury mailem. */
export async function resendInvoice(b: Booking, to?: string) {
  if (!b.invoiceId) throw new Error("Brak faktury");
  const email = to || (b.invoiceBuyer as InvoiceBuyer | null)?.email || b.email;
  await api(`/invoices/${b.invoiceId}/send_by_email.json?email_to=${encodeURIComponent(email)}&email_pdf=true`, {});
  await prisma.booking.updateMany({ where: b.groupId ? { groupId: b.groupId } : { id: b.id }, data: { invoiceError: null } });
}
