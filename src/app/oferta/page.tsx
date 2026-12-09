import Arrow from "@/components/Arrow";
import Cta from "@/components/Cta";
import RigCards from "@/components/home/RigCards";
import Rich from "@/components/Rich";
import Split from "@/components/Split";
import CarBand from "@/components/sims/CarBand";
import DofExplainer from "@/components/sims/DofExplainer";
import { SIMULATORS } from "@/config/site";
import { SIM_STORIES } from "@/content/sims";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "Nasze symulatory" };

// Zdjęcia z sesji (public/img/sesja/s<numer>.webp) przypisane do stanowisk; pierwsze leży na wierzchu stosu.
const CARS = ["bmw-m4", "bmw-e46", "nissan-370z"];
const STACKS: Record<string, string[]> = {
  dof6: ["07094", "07219", "07316", "07239", "07352"],
  "dof5-a": ["07618", "07713", "07658", "07644", "07690", "07746"],
  "dof5-b": ["07695", "07719", "07663", "07690", "07758", "07644"],
  gt3: ["07861", "07788", "07848", "07763", "07797"],
  "bmw-m4": ["07940", "08054", "07889", "07916", "07903", "07880", "08064"],
  "bmw-e46": ["08071", "08244", "08139", "08092", "08237"],
  "nissan-370z": ["08417", "08359", "08428", "08424", "08399", "08286", "08334"],
};

export default function Page() {
  const l = getLang();
  const formats = [
    { n: "15–30", pl: ["Szybki stint", "Wpadasz, ustawiamy fotel, jedziesz. *Idealne na pierwszy raz.*"], en: ["Quick stint", "Drop in, we set your seat, you drive. *Perfect for a first time.*"] },
    { n: "60–120", pl: ["Pełny wyścig", "Kwalifikacje, wyścig i *rewanż z kumplem* na stanowisku obok."], en: ["Full race", "Qualifying, a race and a *rematch with your mate* on the next rig."] },
    { n: "90+", pl: ["Cały salon", "Urodziny, firma, liga znajomych. *Wszystkie stanowiska dla Was.* Ustalamy telefonicznie."], en: ["Whole venue", "Birthday, company event, a league with friends. *All rigs to yourselves.* Arranged by phone."] },
  ];
  return (
    <>
      <div className="wrap page-hero">
        <p className="eyebrow">{tr(l, { pl: "Stanowiska", en: "Rigs" })}</p>
        <Split as="h1" text={tr(l, { pl: "Nasze *symulatory.*", en: "Our *simulators.*" })} />
        <p>
          <Rich
            text={tr(l, {
              pl: "Siadasz w *pełnej karoserii* z oryginalnym kokpitem. Platformy 5DOF i 6DOF oddają *każde hamowanie i każdy uślizg.*",
              en: "You sit in a *full car body* with its original cockpit. 5DOF and 6DOF platforms pass on *every brake and every slide.*",
            })}
          />
        </p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <RigCards lang={l} soon={tr(l, { pl: "W budowie", en: "Being built" })} from={tr(l, { pl: "od", en: "from" })} />
        </div>
      </section>
      <section className="section" id="auta">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{tr(l, { pl: "Prawdziwe samochody. Wirtualne trasy.", en: "Real cars. Virtual tracks." })}</p>
            <Split className="sec-title" text={tr(l, { pl: "M4, E46 i 370Z. *Każde ma swoją historię.*", en: "M4, E46 and 370Z. *Each has a story.*" })} />
            <p className="sec-lead" data-reveal>
              <Rich text={tr(l, { pl: "Siadasz w samochodowym fotelu, przed Tobą ożywają *oryginalne zegary*. Zmieniasz bieg, ustawiasz nawiew. Każdy kilometr z symulatora trafia na *prawdziwy licznik* auta.", en: "You sit in a real car seat and the *original gauges* come alive. Shift gears, set the vents. Every kilometre in the sim lands on the car's *real odometer*." })} />
            </p>
          </div>
          <div className="bands">
            {SIMULATORS.filter((s) => CARS.includes(s.id) && STACKS[s.id] && SIM_STORIES[s.id]).map((sim, i) => {
              const id = sim.id;
              return (
                <CarBand key={id} id={id} n={SIMULATORS.indexOf(sim) + 1} name={sim.name} story={SIM_STORIES[id]} photos={STACKS[id].map((p) => `/img/sesja/s${p}.webp`)} flip={i % 2 === 1} />
              );
            })}
          </div>
          <div className="cta-row" style={{ marginTop: 50, justifyContent: "center" }} data-reveal>
            <Cta href="/rezerwacja" big>{tr(l, { pl: "Wybierz auto i zarezerwuj", en: "Pick a car and book" })}</Cta>
          </div>
        </div>
      </section>

      <section className="section" id="ruch">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{tr(l, { pl: "Symulatory ruchome", en: "Motion rigs" })}</p>
            <Split className="sec-title" text={tr(l, { pl: "Poczuj, co dzieje się *z samochodem.*", en: "Feel what the car *is doing.*" })} />
            <p className="sec-lead" data-reveal>
              <Rich text={tr(l, { pl: "Tarki, mocne hamowanie, zmiana kierunku w drifcie, dobicie zawieszenia. Ruch platformy, siła na kierownicy i praca pedałów angażują *całe ciało*. Najedź na ruch i zobacz, jak pracuje kokpit.", en: "Kerbs, heavy braking, a direction change mid-drift, the suspension bottoming out. Platform motion, wheel force and pedals work your *whole body*. Hover a motion to see the cockpit move." })} />
            </p>
          </div>
          <DofExplainer />
          <div className="motion-table" data-reveal>
            <table>
              <thead>
                <tr><th /><th>6DOF</th><th>5DOF #1</th><th>5DOF #2</th></tr>
              </thead>
              <tbody>
                <tr><th>Ruch</th><td>6 stopni swobody, 6 siłowników</td><td>5 stopni swobody</td><td>5 stopni swobody</td></tr>
                <tr><th>Kierownica</th><td>Simucube 2 Pro</td><td>Simucube 2 Pro</td><td>Simagic 28 Nm</td></tr>
                <tr><th>Pedały</th><td>Simagic P1000</td><td>Heusinkveld</td><td>Heusinkveld</td></tr>
                <tr><th>Ręczny</th><td>Hydrauliczny</td><td>Hydrauliczny Conspit</td><td>Hydrauliczny Conspit</td></tr>
                <tr><th>Skrzynia</th><td>Shifter Fanatec ClubSport</td><td>Simagic DS-8X</td><td>Simagic DS-8X</td></tr>
                <tr><th>Ekran</th><td>3× Gigabyte 34″</td><td>Samsung 32:9, 240 Hz</td><td>Samsung 32:9, 240 Hz</td></tr>
                <tr><th>Komputer</th><td>RTX 5080</td><td>RTX 5080</td><td>RTX 5080</td></tr>
                <tr><th>Tryby</th><td>Drift / Race</td><td>Race</td><td>Drift / Race</td></tr>
                <tr className="mt-cta"><th /><td><a href="/oferta/dof6">Więcej o 6DOF <Arrow /></a></td><td><a href="/oferta/dof5-a">Więcej <Arrow /></a></td><td><a href="/oferta/dof5-b">Więcej <Arrow /></a></td></tr>
              </tbody>
            </table>
          </div>
          <p className="motion-note" data-reveal>
            <Rich text={tr(l, { pl: "Szukasz *najmocniejszych wrażeń*? Zacznij od 6DOF. Jedziesz z kumplem? Weźcie *dwa 5DOF obok siebie* i porównajcie czasy.", en: "After the *strongest feel*? Start with 6DOF. Coming with a mate? Take *both 5DOF rigs side by side* and compare lap times." })} />
          </p>
          <div className="bands" style={{ marginTop: 80 }}>
            {SIMULATORS.filter((s) => !CARS.includes(s.id) && STACKS[s.id] && SIM_STORIES[s.id]).map((sim, i) => (
              <CarBand key={sim.id} id={sim.id} n={SIMULATORS.indexOf(sim) + 1} name={sim.name} story={SIM_STORIES[sim.id]} photos={STACKS[sim.id].map((p) => `/img/sesja/s${p}.webp`)} flip={i % 2 === 1} />
            ))}
          </div>
        </div>
      </section>


      <section className="section">
        <div className="wrap">
          <div className="sec-head" data-reveal>
            <p className="eyebrow">{tr(l, { pl: "Formaty", en: "Formats" })}</p>
            <Split className="sec-title" text={tr(l, { pl: "Jak chcesz *jechać?*", en: "How do you want *to drive?*" })} />
          </div>
          <div className="cards">
            {formats.map((f, i) => (
              <div className="card glass" key={i} data-reveal data-delay={i * 110} style={{ minHeight: 240, alignContent: "space-between" }}>
                <span className="fmt-n">
                  {f.n} <small>min</small>
                </span>
                <h3>{f[l][0]}</h3>
                <p>
                  <Rich text={f[l][1]} />
                </p>
              </div>
            ))}
          </div>
          <div className="cta-row" style={{ marginTop: 40 }} data-reveal>
            <Cta href="/rezerwacja">{tr(l, { pl: "Zarezerwuj", en: "Book now" })}</Cta>
            <Cta href="/cennik" ghost>
              {tr(l, { pl: "Zobacz cennik", en: "See pricing" })}
            </Cta>
          </div>
        </div>
      </section>
    </>
  );
}
