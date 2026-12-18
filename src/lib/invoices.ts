import { Prisma, type Booking, type Voucher } from "@prisma/client";
import { z } from "zod";
import { SITE, simById } from "@/config/site";
import { prisma } from "./db";

// Faktury VAT przez Fakturownię (konto klienta). Zmienne w Vercel:
// FAKTUROWNIA_DOMAIN (np. 2realsimracing.fakturownia.pl), FAKTUROWNIA_API_TOKEN
// (Fakturownia → Ustawienia → Ustawienia konta → Integracja → Kod autoryzacyjny API),
// opcjonalnie FAKTUROWNIA_VAT (domyślnie SITE.vatRate = 8).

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

async function api<T>(path: string, body?: unknown, method?: "PUT"): Promise<T> {
  const r = await fetch(`${host()}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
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
  if (lead.invoiceNumber && !lead.invoiceBuyer && !buyerOverride) return { number: lead.invoiceNumber, token: lead.invoiceToken };
  if (lead.invoiceNumber && lead.invoiceBuyer) return { number: lead.invoiceNumber, token: lead.invoiceToken };
  if (lead.invoiceNumber) throw new Error(`Do tej rezerwacji jest już paragon ${lead.invoiceNumber}. Fakturę wystaw w Fakturowni przyciskiem „Utwórz fakturę do paragonu”.`);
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

  const vat = Number(process.env.FAKTUROWNIA_VAT ?? SITE.vatRate);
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
  const vat = Number(process.env.FAKTUROWNIA_VAT ?? SITE.vatRate);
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
        description: `Rezerwacja: ${[...new Set(list.map((x) => x.start.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" })))].join("; ")} (kod ${list.map((x) => x.code).join(", ")})`,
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
    // Klient ma paragon od razu mailem, nawet gdy komputer z drukarką w salonie jest wyłączony.
    await api(`/invoices/${r.id}/send_by_email.json?email_to=${encodeURIComponent(lead.email)}&email_pdf=true`, {}).catch(() => {});
    return { number: r.number };
  } catch (e) {
    await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { invoiceError: `Paragon: ${String(e).slice(0, 280)}` } });
    throw e;
  }
}

/**
 * Voucher podarunkowy = bon jednego przeznaczenia (jedna usługa, jedna stawka VAT), więc VAT przy sprzedaży:
 * faktura na firmę albo paragon w Fakturowni od razu po zapłacie. Jazda opłacona potem voucherem nie dostaje
 * drugiego paragonu (rezerwacje z ceną 0 są pomijane, przy dopłacie paragon jest tylko na dopłatę).
 */
export async function issueVoucherDoc(v: Voucher, title: string) {
  if (v.invoiceNumber || v.price <= 0 || !invoicesLive()) return null;
  if (!["ACTIVE", "USED"].includes(v.status) || !v.paidAt || v.paymentProvider === "test") return null;
  const buyer = v.invoiceBuyer ? InvoiceBuyer.safeParse(v.invoiceBuyer) : null;
  if (!buyer && !receiptsLive()) return null;
  if (buyer && !buyer.success) {
    await prisma.voucher.update({ where: { id: v.id }, data: { invoiceError: "Błędne dane firmy (NIP albo adres)." } });
    throw new Error("Błędne dane do faktury (voucher)");
  }
  const vat = Number(process.env.FAKTUROWNIA_VAT ?? SITE.vatRate);
  const noMail = v.buyerEmail.endsWith(".invalid");
  const email = (buyer?.success && buyer.data.email) || (noMail ? "" : v.buyerEmail);
  const common = {
    issue_date: day(new Date()),
    sell_date: day(v.paidAt),
    place: "Warszawa",
    buyer_email: email,
    payment_type: METHOD[v.paymentMethod ?? ""] ?? (v.paymentProvider === "onsite" ? "card" : "Tpay"),
    status: "paid",
    paid: (v.price / 100).toFixed(2),
    paid_date: day(v.paidAt),
    payment_to_kind: "off",
    oid: `V-${v.code}`,
    oid_unique: "yes",
    positions: [{ name: `Voucher podarunkowy 2Real Simracing: ${title} (kod ${v.code})`, quantity: 1, total_price_gross: (v.price / 100).toFixed(2), tax: vat }],
  };
  try {
    let invoice: Record<string, unknown>;
    if (buyer?.success) {
      const b = buyer.data;
      invoice = { ...common, kind: "vat", buyer_name: b.company, buyer_tax_no: b.nip.replace(/\D/g, ""), buyer_street: b.street, buyer_post_code: b.postCode.includes("-") ? b.postCode : `${b.postCode.slice(0, 2)}-${b.postCode.slice(2)}`, buyer_city: b.city, buyer_country: "PL", buyer_person: "", description: `Voucher ${v.code}` };
    } else invoice = { ...common, kind: "receipt", buyer_name: v.buyerName };
    const r = await api<{ id: number; number: string; token: string }>("/invoices.json", { invoice });
    await prisma.voucher.update({ where: { id: v.id }, data: { invoiceId: String(r.id), invoiceNumber: r.number, invoiceToken: r.token, invoiceError: null } });
    if (email) await api(`/invoices/${r.id}/send_by_email.json?email_to=${encodeURIComponent(email)}&email_pdf=true`, {}).catch(() => {});
    return { number: r.number };
  } catch (e) {
    await prisma.voucher.update({ where: { id: v.id }, data: { invoiceError: String(e).slice(0, 300) } });
    throw e;
  }
}

/** Zaległe dokumenty za vouchery (np. sprzedane przed podpięciem Fakturowni 15.12.2026). */
export async function issueMissingVoucherDocs(title: (v: Voucher) => string) {
  if (!invoicesLive()) return 0;
  const list = await prisma.voucher.findMany({ where: { status: { in: ["ACTIVE", "USED"] }, invoiceNumber: null, invoiceError: null, price: { gt: 0 }, paymentProvider: { in: ["tpay", "onsite"] } }, take: 10 });
  let n = 0;
  for (const v of list) if (await issueVoucherDoc(v, title(v)).catch((e) => (console.error(`[alarm] dokument voucher ${v.code}:`, String(e).slice(0, 300)), null))) n++;
  return n;
}

/** Ponowna wysyłka już wystawionej faktury mailem. */
export async function resendInvoice(b: Booking, to?: string) {
  if (!b.invoiceId) throw new Error("Brak faktury");
  const email = to || (b.invoiceBuyer as InvoiceBuyer | null)?.email || b.email;
  await api(`/invoices/${b.invoiceId}/send_by_email.json?email_to=${encodeURIComponent(email)}&email_pdf=true`, {});
  await prisma.booking.updateMany({ where: b.groupId ? { groupId: b.groupId } : { id: b.id }, data: { invoiceError: null } });
}

// ---- Kolejka druku fiskalnego ----
// Paragon powstaje od razu (też w nocy), a na drukarkę idzie, gdy w salonie działa komputer z Paragony.pl.
// Próbujemy w godzinach pracy salonu (cron co 5 min) i przyciskiem w panelu. Fakturownia nie opisuje w API
// pola „zafiskalizowany”, więc sprawdzamy każde pole z „fiscal/fiskal” i e_receipt_view_url, a odpowiedź zapisujemy w fiscalNote.

const NO = new Set(["", "false", "0", "no", "none", "null", "nie", "not_printed", "pending", "error", "failed"]);
function fiscalMarker(inv: Record<string, unknown>) {
  if (inv.e_receipt_view_url) return "e-paragon";
  for (const [k, v] of Object.entries(inv)) {
    if (!/fiscal|fiskal/i.test(k) || v === null || v === undefined || v === false) continue;
    if (typeof v === "object") continue;
    if (!NO.has(String(v).toLowerCase())) return `${k}=${String(v).slice(0, 40)}`;
  }
  return null;
}
const fiscalFields = (inv: Record<string, unknown>) =>
  Object.entries(inv).filter(([k]) => /fiscal|fiskal|e_receipt|print/i.test(k)).map(([k, v]) => `${k}=${JSON.stringify(v)}`.slice(0, 80)).join("; ");

/** Wysyła zaległe paragony na drukarkę. force: ponów też te, które Fakturownia już przyjęła (przycisk w panelu). */
export async function fiscalizePending(opts: { only?: string; force?: boolean } = {}) {
  const out = { printed: 0, sent: 0, failed: 0, waiting: 0, created: 0 };
  if (!receiptsLive()) return out;
  // Zaległe paragony: opłacone online rezerwacje osób prywatnych bez paragonu (np. sprzed włączenia paragonów, od 8.12.2026).
  if (!opts.only) {
    const missing = await prisma.booking.findMany({
      where: { status: { in: ["PAID", "COMPLETED", "NO_SHOW"] }, paymentProvider: "tpay", invoiceNumber: null, invoiceBuyer: { equals: Prisma.DbNull }, paidAt: { gte: new Date("2026-12-08T00:00:00+01:00") } },
      take: 20,
    });
    for (const b of missing) {
      const r = await issueReceipt(b).catch((e) => {
        console.error(`[alarm] paragon ${b.code}:`, String(e).slice(0, 400));
        return null;
      });
      if (r) out.created++;
    }
    if (missing.length) console.log(`[paragony] zaległe: ${missing.length}, utworzone: ${out.created}`);
  }
  // Drukiem steruje strona tylko z FAKTUROWNIA_KOLEJKA=1; bez tego paragon drukuje sama Fakturownia (automatyczna fiskalizacja),
  // a my tylko odczytujemy status do panelu.
  const queue = process.env.FAKTUROWNIA_KOLEJKA === "1" || !!opts.force;
  const rows = await prisma.booking.findMany({
    where: { invoiceId: opts.only ?? { not: null }, invoiceBuyer: { equals: Prisma.DbNull }, fiscalAt: null, status: { in: ["PAID", "COMPLETED", "NO_SHOW"] } },
    orderBy: { paidAt: "asc" },
    take: 60,
  });
  const byDoc = new Map<string, Booking[]>();
  for (const b of rows) byDoc.set(b.invoiceId!, [...(byDoc.get(b.invoiceId!) ?? []), b]);
  for (const [doc, list] of byDoc) {
    const ids = list.map((x) => x.id);
    const b = list[0];
    try {
      const inv = await api<Record<string, unknown>>(`/invoices/${doc}.json`);
      const mark = fiscalMarker(inv);
      if (mark) {
        await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { fiscalAt: new Date(), fiscalNote: mark } });
        out.printed++;
        continue;
      }
      // Fakturownia przyjęła już druk: nie wysyłamy drugi raz sami (ryzyko podwójnego paragonu), chyba że ktoś kliknie w panelu.
      if (!queue || (b.fiscalSentAt && !opts.force)) {
        out.waiting++;
        continue;
      }
      const r = await fetch(`${host()}/invoices/fiscal_print?invoice_ids[]=${doc}`, {
        headers: { Authorization: `Bearer ${process.env.FAKTUROWNIA_API_TOKEN}`, Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      const text = (await r.text()).slice(0, 200);
      const ok = r.ok && !/error|błąd|blad|brak|offline|nie /i.test(text);
      await prisma.booking.updateMany({
        where: { id: { in: ids } },
        data: { fiscalTries: { increment: 1 }, fiscalSentAt: ok ? new Date() : null, fiscalNote: `${r.status} ${text} | ${fiscalFields(inv)}`.slice(0, 500) },
      });
      if (ok) out.sent++;
      else out.failed++;
    } catch (e) {
      await prisma.booking.updateMany({ where: { id: { in: ids } }, data: { fiscalTries: { increment: 1 }, fiscalNote: String(e).slice(0, 300) } });
      out.failed++;
    }
  }
  return out;
}

/**
 * Voucher wykorzystany na rezerwację: dopisujemy jej termin do notatki dokumentu vouchera w Fakturowni
 * (kub 15.12). Notatka wewnętrzna nie zmienia kwot ani danych fiskalnych.
 */
export async function noteVoucherBooking(voucherCode: string, line: string) {
  const v = await prisma.voucher.findUnique({ where: { code: voucherCode } });
  if (!v?.invoiceId || !invoicesLive()) return;
  const cur = await api<{ internal_note?: string | null }>(`/invoices/${v.invoiceId}.json`);
  const note = [cur.internal_note?.trim(), line].filter(Boolean).join("\n");
  await api(`/invoices/${v.invoiceId}.json`, { invoice: { internal_note: note } }, "PUT");
}
