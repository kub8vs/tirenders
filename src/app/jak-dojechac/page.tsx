import Cta from "@/components/Cta";
import SalonMap from "@/components/SalonMap";
import Split from "@/components/Split";
import { HOURS, SITE } from "@/config/site";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "Jak dojechać", description: "Dojazd do 2Real Simracing, ul. Postępu 11, Warszawa (Służewiec). Wjazd od Marynarskiej, parking na miejscu." };

const DAYS = { pl: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

export default function Page() {
  const l = getLang();
  const steps = [
    {
      n: "01",
      pl: ["Autem", "Z Marynarskiej skręć w prawo w *ul. Postępu*. Po ok. 150 m skręć w prawo w *bramę* (żółta kropka), objedź budynek z lewej i stań na *parkingu za salonem* (fioletowa pinezka). Przycisk „Wyznacz trasę” prowadzi prosto tam."],
      en: ["By car", "From Marynarska turn right into *Postępu*. After about 150 m turn right through the *gate* (yellow dot), go round the building on the left and park *behind the venue* (purple pin). The directions button takes you straight there."],
    },
    {
      n: "02",
      pl: ["Wejście", "Wejście (niebieska pinezka) jest od dwóch stron: *od ul. Postępu* i *od strony parkingu*. Recepcja od razu za drzwiami."],
      en: ["Entrance", "The entrance (blue pin) works from both sides: *from Postępu street* and *from the car park*. Reception is right inside."],
    },
    {
      n: "03",
      pl: ["Komunikacją", "Autobus lub tramwaj do przystanku *Postępu* na Marynarskiej, potem około 3 minuty pieszo w dół ul. Postępu."],
      en: ["Public transport", "Bus or tram to the *Postępu* stop on Marynarska, then about 3 minutes on foot down Postępu."],
    },
  ];
  const rich = (t: string) => t.split("*").map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));
  return (
    <>
      <div className="wrap page-hero">
        <p className="eyebrow">{tr(l, { pl: "Jak dojechać", en: "Getting here" })}</p>
        <Split as="h1" text={tr(l, { pl: "Postępu 11. *Wjazd od Marynarskiej.*", en: "Postępu 11. *Drive in from Marynarska.*" })} />
        <p>{SITE.address}</p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="map-with-film">
            <SalonMap size="big" lang={l} />
            <figure className="drive-film">
              <video src="/video/wjazd-parking.mp4" poster="/video/wjazd-parking.webp" autoPlay muted loop playsInline controls preload="metadata" />
              <figcaption>{tr(l, { pl: "Film: tak wjeżdżasz na nasz darmowy parking", en: "Video: driving in to our free car park" })}</figcaption>
            </figure>
          </div>
          <ol className="route-steps">
            {steps.map((s) => (
              <li key={s.n}>
                <span>{s.n}</span>
                <b>{s[l][0]}</b>
                <p>{rich(s[l][1])}</p>
              </li>
            ))}
          </ol>
          <dl className="route-hours">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <div key={d}>
                <dt>{DAYS[l][d]}</dt>
                <dd>{HOURS[d] ? `${HOURS[d]!.open}–${HOURS[d]!.close}` : tr(l, { pl: "zamknięte", en: "closed" })}</dd>
              </div>
            ))}
          </dl>
          <div className="cta-row" style={{ marginTop: 40 }}>
            <Cta href="/rezerwacja" big>
              {tr(l, { pl: "Zarezerwuj jazdę", en: "Book a drive" })}
            </Cta>
            {SITE.phone && (
              <Cta href={`tel:${SITE.phone.replace(/\s/g, "")}`} ghost>
                {SITE.phone}
              </Cta>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
