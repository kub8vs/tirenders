import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Bars, HBars } from "@/components/panel/Charts";
import PeriodTabs, { periodOf } from "@/components/panel/PeriodTabs";
import { staffUser } from "@/lib/auth";
import { pln } from "@/lib/pricing";
import { dailySeries, lastDays, periodStats } from "@/lib/stats";
import { warsaw, zoned } from "@/lib/time";
import { analyticsReady, sum, visits } from "@/lib/vercelAnalytics";

export const dynamic = "force-dynamic";

const zl = (g: number) => pln(Math.round(g / 100) * 100);
const pctOf = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "0%");

// Wszystkie statystyki w jednym miejscu: płatności, obecność, stanowiska, kody, klienci i odwiedziny strony.
export default async function Page({ searchParams }: { searchParams: { p?: string } }) {
  if (!(await staffUser("finance"))) redirect("/panel");
  const days = periodOf(searchParams.p);
  const r = lastDays(days);
  const since = warsaw(r.from, "00:00");
  const [s, daily, vDaily, vPages, vRefs] = await Promise.all([
    periodStats(r),
    dailySeries(r),
    analyticsReady() ? visits(["day"], since, new Date(), 400) : Promise.resolve(null),
    analyticsReady() ? visits(["requestPath"], since, new Date(), 20) : Promise.resolve(null),
    analyticsReady() ? visits(["referrerHostname"], since, new Date(), 6) : Promise.resolve(null),
  ]);
  const live = s.live;
  const now = Date.now();
  const net = (b: (typeof live)[number]) => b.priceGross - b.refundAmount + b.priceAdjust;

  // Kanały płatności
  const ch = {
    online: live.filter((b) => !b.voucherAmount && b.source !== "ADMIN" && b.paymentMethod !== "ONSITE"),
    phone: live.filter((b) => !b.voucherAmount && b.source === "ADMIN" && b.paymentMethod !== "ONSITE"),
    onsite: live.filter((b) => !b.voucherAmount && b.paymentMethod === "ONSITE"),
    voucher: live.filter((b) => b.voucherAmount > 0),
  };

  // Vouchery: sprzedane w okresie (data zapłaty) i wykorzystane na jazdy
  const until = new Date();
  const vSold = await prisma.voucher.findMany({ where: { paidAt: { gte: since, lte: until }, status: { in: ["ACTIVE", "USED"] } }, select: { price: true, value: true, source: true } });
  const vOnline = vSold.filter((v) => v.source === "ONLINE");
  const vSalon = vSold.filter((v) => v.source === "SALON");
  const vUsedValue = ch.voucher.reduce((a, b) => a + b.voucherAmount, 0);
  const vOpen = await prisma.voucher.aggregate({ where: { status: "ACTIVE" }, _sum: { balance: true }, _count: true });
  const chSum = (l: typeof live) => l.reduce((a, b) => a + net(b), 0);

  // Obecność (tylko jazdy, które już się zaczęły)
  const started = live.filter((b) => b.start.getTime() <= now);
  const came = started.filter((b) => b.checkedInAt).length;
  const noShow = started.filter((b) => b.status === "NO_SHOW").length;
  const unmarked = started.length - came - noShow;

  // Kody rabatowe
  const codes = new Map<string, { n: number; disc: number }>();
  for (const b of live.filter((x) => x.discountCode)) {
    const v = codes.get(b.discountCode!) ?? { n: 0, disc: 0 };
    v.n++;
    v.disc += b.discountAmount;
    codes.set(b.discountCode!, v);
  }

  // Godziny startu
  const hours = new Map<number, number>();
  for (const b of live) hours.set(zoned(b.start).hh, (hours.get(zoned(b.start).hh) ?? 0) + 1);

  const newC = s.customers.filter((c) => c.type === "Nowy").length;
  const visitors = sum(vDaily, "visitors");
  const bookingVisitors = Number(vPages?.find((p) => p.requestPath === "/rezerwacja")?.visitors ?? 0);
  const onlineOrders = new Set(ch.online.map((b) => b.groupId ?? b.id)).size;

  return (
    <>
      <div className="head">
        <h1>Statystyki</h1>
        <PeriodTabs base="/panel/statystyki" current={days} />
      </div>
      <p className="muted" style={{ marginTop: -10, marginBottom: 18, fontSize: 13 }}>Okres {r.from} – {r.to}. Jazdy liczą się w dniu jazdy, także te dopisane wstecz w kalendarzu.</p>

      <div className="kpis">
        <div className="kpi glass"><span>Przychód razem</span><b>{zl(s.totalGross + vSold.reduce((a, v) => a + v.price, 0))}</b><small>jazdy {zl(s.revenueGross)} · sklep {zl(s.salesGross)} · vouchery {zl(vSold.reduce((a, v) => a + v.price, 0))}</small></div>
        <div className="kpi glass"><span>Jazdy</span><b>{s.count}</b><small>{Math.round(s.minutes / 60)} h na symulatorach</small></div>
        <div className="kpi glass"><span>Średnio za jazdę</span><b>{zl(s.avg)}</b><small>obłożenie {Math.round(s.occupancyAll * 100)}%</small></div>
        <div className="kpi glass"><span>Klienci</span><b>{s.customers.length}</b><small>{newC} nowych · {s.customers.length - newC} wróciło</small></div>
      </div>

      <h2>Jak płacili</h2>
      <div className="kpis">
        <div className="kpi glass"><span>Przez stronę</span><b>{ch.online.length}</b><small>{zl(chSum(ch.online))} · {pctOf(ch.online.length, live.length)} jazd</small></div>
        <div className="kpi glass"><span>Telefon + link</span><b>{ch.phone.length}</b><small>{zl(chSum(ch.phone))} · {pctOf(ch.phone.length, live.length)} jazd</small></div>
        <div className="kpi glass"><span>Na miejscu</span><b>{ch.onsite.length}</b><small>{zl(chSum(ch.onsite))} · {pctOf(ch.onsite.length, live.length)} jazd</small></div>
        <div className="kpi glass"><span>Z vouchera</span><b>{ch.voucher.length}</b><small>voucherem {zl(vUsedValue)} · dopłaty {zl(chSum(ch.voucher))}</small></div>
        <div className="kpi glass"><span>Odwołania i zwroty</span><b>{s.cancellations.length}</b><small>zwrócono {zl(s.refunds)}</small></div>
      </div>
      <div className="glass panel-box" style={{ marginTop: 12 }}>
        <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Metody płatności</b>
        <HBars fmt={zl} rows={[...s.byMethod.entries()].sort((a, b) => b[1].gross - a[1].gross).map(([k, v]) => ({ label: k, value: v.gross, note: `(${v.count})` }))} />
      </div>

      <h2>Vouchery</h2>
      <div className="kpis">
        <div className="kpi glass"><span>Sprzedane</span><b>{vSold.length}</b><small>{zl(vSold.reduce((a, v) => a + v.price, 0))} wpłat</small></div>
        <div className="kpi glass"><span>Przez stronę</span><b>{vOnline.length}</b><small>{zl(vOnline.reduce((a, v) => a + v.price, 0))}</small></div>
        <div className="kpi glass"><span>W salonie</span><b>{vSalon.length}</b><small>{zl(vSalon.reduce((a, v) => a + v.price, 0))}</small></div>
        <div className="kpi glass"><span>Do wykorzystania</span><b>{vOpen._count}</b><small>{zl(vOpen._sum.balance ?? 0)} na aktywnych voucherach (łącznie)</small></div>
      </div>

      <h2>Obecność</h2>
      <div className="kpis">
        <div className="kpi glass"><span>Przyszli</span><b>{came}</b><small>{pctOf(came, started.length)} jazd, które już były</small></div>
        <div className="kpi glass"><span>Nie przyszli</span><b>{noShow}</b><small>{pctOf(noShow, started.length)}</small></div>
        <div className="kpi glass"><span>Nieoznaczone</span><b>{unmarked}</b><small>zaznacz w Kalendarzu albo Recepcji</small></div>
        <div className="kpi glass"><span>Przed nami</span><b>{live.length - started.length}</b><small>jazd w tym okresie jeszcze nie było</small></div>
      </div>

      <h2>Dzień po dniu</h2>
      <Bars title="Przychód z jazd" fmt={zl} data={daily.map((d) => ({ label: `${d.date.slice(8, 10)}.${d.date.slice(5, 7)}`, value: d.gross }))} />

      <div className="grid-2" style={{ marginTop: 12 }}>
        <div className="glass panel-box">
          <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Stanowiska: przychód</b>
          <HBars fmt={zl} rows={s.occupancy.sort((a, b) => b.revenue - a.revenue).map((o) => ({ label: o.sim, value: o.revenue, note: `(${o.sessions} jazd, ${Math.round(o.pct * 100)}%)` }))} />
        </div>
        <div className="glass panel-box">
          <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Godziny startu</b>
          <HBars fmt={String} rows={[...hours.entries()].sort((a, b) => a[0] - b[0]).map(([h, n]) => ({ label: `${String(h).padStart(2, "0")}:00`, value: n }))} />
        </div>
        <div className="glass panel-box">
          <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Kody rabatowe</b>
          <HBars fmt={String} rows={[...codes.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => ({ label: k, value: v.n, note: `(rabat ${zl(v.disc)})` }))} />
        </div>
        <div className="glass panel-box">
          <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Czas jazdy</b>
          <HBars fmt={String} rows={[15, 30, 60, 90, 120].map((d) => ({ label: `${d} min`, value: live.filter((b) => b.durationMin === d).length })).filter((x) => x.value)} />
        </div>
      </div>

      <h2>Strona internetowa</h2>
      {vDaily === null ? (
        <p className="muted">Odwiedziny pokażą się po dodaniu tokenu Vercel (instrukcja w zakładce „Strona i odwiedziny”).</p>
      ) : (
        <>
          <div className="kpis">
            <div className="kpi glass"><span>Odwiedzający</span><b>{visitors}</b><small>{sum(vDaily, "pageviews")} wyświetleń</small></div>
            <div className="kpi glass"><span>Otworzyli rezerwację</span><b>{bookingVisitors}</b><small>{pctOf(bookingVisitors, visitors)} odwiedzających</small></div>
            <div className="kpi glass"><span>Zapłacili przez stronę</span><b>{onlineOrders}</b><small>{pctOf(onlineOrders, bookingVisitors)} z otwierających rezerwację</small></div>
            <div className="kpi glass"><span>Przychód na odwiedzającego</span><b>{zl(visitors ? chSum(ch.online) / visitors : 0)}</b><small>tylko płatności przez stronę</small></div>
          </div>
          <div className="glass panel-box" style={{ marginTop: 12 }}>
            <b style={{ fontWeight: 500, display: "block", marginBottom: 10 }}>Skąd przychodzą</b>
            <HBars fmt={String} rows={(vRefs ?? []).map((x) => ({ label: String(x.referrerHostname || "wpisany adres / aplikacja"), value: Number(x.visitors) || 0 }))} />
          </div>
        </>
      )}
      <p className="muted" style={{ marginTop: 16, fontSize: 13 }}>Więcej szczegółów: Finanse, Raporty Excel, Strona i odwiedziny.</p>
    </>
  );
}
