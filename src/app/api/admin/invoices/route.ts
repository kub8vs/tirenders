import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { staffUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { InvoiceBuyer, fiscalizePending, issueInvoice, resendInvoice } from "@/lib/invoices";

const Body = z.object({
  action: z.enum(["issue", "resend", "fiscal"]),
  code: z.string().trim().min(4).max(12),
  buyer: InvoiceBuyer.optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
});

/** Panel: wystawienie faktury do opłaconej rezerwacji (po kodzie) albo ponowna wysyłka mailem. */
export async function POST(req: Request) {
  const u = await staffUser("invoices");
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Sprawdź NIP, kod pocztowy i dane firmy." }, { status: 400 });
  if (p.data.action === "fiscal") {
    // Paragony, które jeszcze nie są zafiskalizowane, idą na drukarkę jeszcze raz (komputer z Paragony.pl musi działać).
    const r = await fiscalizePending({ force: true });
    await audit(u.email, "paragony: druk zaległych", { details: JSON.stringify(r) });
    return NextResponse.json({ ok: true, ...r });
  }
  const b = await prisma.booking.findUnique({ where: { code: p.data.code.toUpperCase() } });
  if (!b) return NextResponse.json({ error: "Nie ma rezerwacji z tym kodem." }, { status: 404 });
  try {
    if (p.data.action === "resend") {
      await resendInvoice(b, p.data.email || undefined);
      await audit(u.email, "faktura: ponowna wysyłka", { bookingId: b.id, details: b.invoiceNumber ?? "" });
      return NextResponse.json({ ok: true });
    }
    if (!p.data.buyer && !b.invoiceBuyer) return NextResponse.json({ error: "Podaj dane firmy." }, { status: 400 });
    const r = await issueInvoice(b, p.data.buyer);
    await audit(u.email, "faktura: wystawiona", { bookingId: b.id, details: r.number ?? "" });
    return NextResponse.json({ ok: true, number: r.number });
  } catch (e) {
    return NextResponse.json({ error: String(e instanceof Error ? e.message : e).slice(0, 300) }, { status: 502 });
  }
}
