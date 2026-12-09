import { BOOKING, GROUP_DISCOUNTS, PRICES, SIMULATORS, WHOLE_SALON_PERCENT, zl } from "@/config/site";

// Cennik per stanowisko, tak jak podał Tirenders. Wszystkie kwoty brutto (z VAT).
export default function PriceTable({ lang }: { lang: "pl" | "en" }) {
  const [a, b] = GROUP_DISCOUNTS;
  return (
    <div>
      <div className="table-scroll">
        <table className="price-table">
          <thead>
            <tr>
              <th scope="col">{lang === "pl" ? "Symulator" : "Rig"}</th>
              {BOOKING.durations.map((d) => (
                <th scope="col" key={d}>
                  {d} min
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIMULATORS.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.name}
                  {s.status !== "ACTIVE" && <small>{lang === "pl" ? "Wkrótce" : "Coming soon"}</small>}
                </td>
                {BOOKING.durations.map((d) => (
                  <td key={d}>{zl(PRICES[s.priceGroup][d])} zł</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="price-note">
        {lang === "pl"
          ? `Wszystkie ceny brutto (z VAT), za jedno stanowisko. Rękawiczki w cenie. Rabat grupowy (stanowiska o tej samej godzinie): ${a.pl} −${a.percent}%, ${b.pl} −${b.percent}%, cały salon −${WHOLE_SALON_PERCENT}% (tylko telefonicznie). Do 30 min jeździ jedna osoba, od 1 h możecie zmieniać kierowcę co 30 min.`
          : `All prices include VAT, per rig. Gloves included. Group discount (rigs at the same time): ${a.en} −${a.percent}%, ${b.en} −${b.percent}%, the whole venue −${WHOLE_SALON_PERCENT}% (by phone only). Up to 30 min one person drives; from 1 h you can swap drivers every 30 min.`}
      </p>
    </div>
  );
}
