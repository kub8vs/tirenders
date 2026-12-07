import { NextResponse } from "next/server";
import { alarm } from "@/lib/alarm";
import { cronAuthorized } from "@/lib/cron";
import { prisma } from "@/lib/db";
import { deskMail } from "@/lib/reception";
import { sendEmail } from "@/lib/notify";
import { pln } from "@/lib/pricing";
import { buildWorkbook, dayRange, monthRange, yesterdayWarsaw } from "@/lib/report";
import { reportEmail } from "@/lib/templates";
import { createSettlement, monthStartWarsaw, type SettlementTotals } from "@/lib/settlements";
import { appUrl } from "@/lib/templates";
import { todayWarsaw, zoned } from "@/lib/time";

export const dynamic = "force-dynamic";

// Codziennie rano: lista dnia dla recepcji (plan awaryjny na papier), raport za wczoraj dla właścicieli,
// a 1. dnia miesiąca dodatkowo raport za poprzedni miesiąc.
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return await daily();
  } catch (e) {
    await alarm("poranna lista recepcji i raporty (cron)", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

async function daily() {
  const date = todayWarsaw();
  const desk = (await prisma.user.findMany({ where: { role: "STAFF" }, select: { email: true } })).map((u) => u.email);
  if (desk.length) {
    const list = await deskMail(date);
    for (const addr of desk)
      await sendEmail({
        to: addr,
        subject: `Lista gości na dziś ${date} (${list.count})`,
        html: reportEmail(`Dziś: ${list.count} rezerwacji`, `<p>Lista na wypadek braku internetu. Ten sam plik możesz wydrukować w panelu: Wydruk dnia.</p>${list.html}`),
        attachments: [{ filename: `lista-gosci-${date}.xlsx`, content: list.buffer }],
      });
  }

  const settled = await monthlySettlement();
  const to = (process.env.REPORT_EMAILS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!to.length) return NextResponse.json({ desk: desk.length, skipped: "REPORT_EMAILS not set", settled });

  const y = yesterdayWarsaw();
  const day = await buildWorkbook(dayRange(y), `Raport dzienny ${y}`);
  const summary = (d: typeof day.data) =>
    `<p>Rezerwacje: <b style="color:#fff">${d.paid.filter((b) => !["REFUNDED", "CANCELLED"].includes(b.status)).length}</b><br>Przychód brutto: <b style="color:#fff">${pln(d.totalGross)}</b><br>Netto: ${pln(d.net)} · VAT: ${pln(d.vat)}</p><p>Szczegóły w załączniku Excel.</p>`;
  for (const addr of to)
    await sendEmail({ to: addr, subject: `Raport dzienny ${y}`, html: reportEmail(`Raport ${y}`, summary(day.data)), attachments: [{ filename: `tirenders-raport-${y}.xlsx`, content: day.buffer }] });

  const today = zoned(new Date());
  let monthly = false;
  if (today.d === 1) {
    const pm = today.m === 1 ? 12 : today.m - 1;
    const py = today.m === 1 ? today.y - 1 : today.y;
    const label = `${py}-${String(pm).padStart(2, "0")}`;
    const month = await buildWorkbook(monthRange(py, pm), `Raport miesięczny ${label}`);
    for (const addr of to)
      await sendEmail({ to: addr, subject: `Raport miesięczny ${label}`, html: reportEmail(`Raport ${label}`, summary(month.data)), attachments: [{ filename: `tirenders-raport-${label}.xlsx`, content: month.buffer }] });
    monthly = true;
  }
  return NextResponse.json({ desk: desk.length, day: y, monthly, settled });
}

/** 1. dnia miesiąca: rozliczenie od poprzedniego rozliczenia do północy i mail do właścicieli z linkiem do PDF. */
async function monthlySettlement() {
  if (zoned(new Date()).d !== 1) return null;
  const s = await createSettlement(monthStartWarsaw(), { auto: true });
  if (!s) return null;
  const t = s.totals as SettlementTotals;
  const owners = (await prisma.user.findMany({ where: { role: "OWNER" }, select: { email: true } })).map((u) => u.email);
  const extra = (process.env.REPORT_EMAILS || "").split(",").map((x) => x.trim()).filter(Boolean);
  const link = `${appUrl()}/panel/rozliczenia/${s.id}`;
  const html = reportEmail(
    `Rozliczenie ${s.number}`,
    `<p>Rezerwacje: <b style="color:#fff">${t.bookings}</b> · ${pln(t.bookingsGross)}<br>Zwroty: ${pln(t.refundsGross)}<br>Sprzedaż w salonie: ${pln(t.salesGross)}<br>Razem brutto: <b style="color:#fff">${pln(t.totalGross)}</b> (netto ${pln(t.net)}, VAT ${pln(t.vat)})<br>Faktury na firmy: ${t.invoices.length} · ${pln(t.invoicedGross)}</p><p><a href="${link}" style="color:#fff">Otwórz rozliczenie i pobierz PDF</a></p>`,
  );
  for (const addr of [...new Set([...owners, ...extra])]) await sendEmail({ to: addr, subject: `Rozliczenie ${s.number}`, html });
  return s.number;
}
