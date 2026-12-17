import VoucherForm from "@/components/vouchers/VoucherForm";
import { PRICES, SIMULATORS, SITE, VOUCHER } from "@/config/site";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "Vouchery", description: "Voucher podarunkowy na jazdę w symulatorze 2Real Simracing w Warszawie. Kod od razu po zakupie, PDF do wydruku." };

export default function Page({ searchParams }: { searchParams: { anulowano?: string } }) {
  const l = getLang();
  const sims = SIMULATORS.filter((s) => s.status === "ACTIVE").map((s) => ({ id: s.id, name: s.name, prices: Object.fromEntries(Object.entries(PRICES[s.priceGroup]).map(([d, p]) => [d, Math.round(Number(p) * 100)])) as Record<number, number> }));
  return (
    <div className="wrap" style={{ paddingTop: "clamp(130px, 13vw, 180px)", paddingBottom: 120 }}>
      <div className="sec-head">
        <p className="eyebrow">{tr(l, { pl: "Vouchery", en: "Gift vouchers" })}</p>
        <h1 className="sec-title">{tr(l, { pl: "Podaruj jazdę.", en: "Gift a drive." })}</h1>
        <p style={{ maxWidth: "60ch", color: "var(--muted)" }}>
          {tr(l, {
            pl: `Voucher na konkretny symulator albo na dowolną kwotę. Kod dostajesz od razu po zapłacie, a mailem przychodzi imienny voucher PDF do wydruku (A6, dwustronny). Ważny ${VOUCHER.validMonths} miesięcy. Voucher w wydaniu fizycznym można natomiast zakupić w naszym lokalu.`,
            en: `A voucher for a chosen simulator or any amount. You get the code right after payment, plus a personalised PDF (A6, two-sided) by email. Valid ${VOUCHER.validMonths} months. A physical voucher can be bought at our venue.`,
          })}
        </p>
      </div>
      {searchParams.anulowano && (
        <p className="v-alert" role="alert">{tr(l, { pl: "Płatność została przerwana. Voucher nie został kupiony, możesz spróbować jeszcze raz.", en: "Payment was cancelled. No voucher was bought, you can try again." })}</p>
      )}
      <VoucherForm lang={l} sims={sims} amounts={VOUCHER.amounts} min={VOUCHER.minAmount} max={VOUCHER.maxAmount} msgMax={VOUCHER.messageMax} phone={SITE.phone ?? ""} />
    </div>
  );
}
