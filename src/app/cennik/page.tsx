import Cta from "@/components/Cta";
import PriceTable from "@/components/PriceTable";
import PricingInfo from "@/components/pricing/PricingInfo";
import Split from "@/components/Split";
import { hoursByDay } from "@/config/site";
import { dowOf, todayWarsaw } from "@/lib/time";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "Cennik" };

export default function Page() {
  const l = getLang();
  const todayDow = dowOf(todayWarsaw());
  return (
    <>
      <div className="wrap page-hero">
        <p className="eyebrow" data-reveal>{tr(l, { pl: "Cennik", en: "Pricing" })}</p>
        <Split as="h1" text={tr(l, { pl: "Płacisz *za minuty.*", en: "Pay *for minutes.*" })} />
        <p data-reveal>{tr(l, { pl: "Ceny brutto (z VAT) za jedno stanowisko. Im więcej Was, tym taniej.", en: "Prices incl. VAT, per rig. The more of you, the cheaper." })}</p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div data-reveal>
            <PriceTable lang={l} />
          </div>
          <div style={{ marginTop: 56 }} data-reveal>
            <p className="eyebrow">{tr(l, { pl: "Godziny otwarcia", en: "Opening hours" })}</p>
            <dl className="hours-list">
              {hoursByDay(l).map((h) => (
                <div key={h.d} className={h.d === todayDow ? "today" : undefined}>
                  <dt>{h.day}{h.d === todayDow && <small>{tr(l, { pl: "dziś", en: "today" })}</small>}</dt>
                  <dd>{h.hours}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div style={{ marginTop: 70 }}>
            <PricingInfo lang={l} />
          </div>
          <div style={{ marginTop: 40 }} data-reveal>
            <Cta href="/rezerwacja">{tr(l, { pl: "Zarezerwuj stanowisko", en: "Book a rig" })}</Cta>
          </div>
        </div>
      </section>
    </>
  );
}
