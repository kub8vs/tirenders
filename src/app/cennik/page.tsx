import Cta from "@/components/Cta";
import PriceTable from "@/components/PriceTable";
import PricingInfo from "@/components/pricing/PricingInfo";
import Split from "@/components/Split";
import { HOURS } from "@/config/site";
import { getLang, tr } from "@/lib/i18n";

const DAYS = { pl: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

export const metadata = { title: "Cennik" };

export default function Page() {
  const l = getLang();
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
            <dl className="route-hours">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <div key={d}>
                  <dt>{DAYS[l][d]}</dt>
                  <dd>{HOURS[d] ? `${HOURS[d]!.open}–${HOURS[d]!.close}` : tr(l, { pl: "zamknięte", en: "closed" })}</dd>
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
