import Arrow from "@/components/Arrow";
import Link from "next/link";
import { notFound } from "next/navigation";
import Cta from "@/components/Cta";
import Rich from "@/components/Rich";
import Split from "@/components/Split";
import { SIM_STORIES } from "@/content/sims";
import PhotoStack from "@/components/sims/PhotoStack";
import { RIG_ORDER, rigNo, stackPhotos } from "@/content/stacks";
import VideoLoop from "@/components/VideoLoop";
import { BOOKING, PRICES, simById, zl } from "@/config/site";
import { SIM_CLIPS } from "@/config/media";
import { getLang, tr } from "@/lib/i18n";

// Język z ciasteczka, więc strona renderuje się na żądanie, jak reszta podstron.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { id: string } }) {
  const s = simById(params.id);
  return { title: s ? s.name : "Nasze symulatory" };
}

// Krótkie opisy do czasu, aż Tirenders przyśle finalne teksty (klient: „opisy dopracujemy wspólnie”).
const KIND: Record<string, { pl: string; en: string }> = {
  STANDARD: { pl: "Pełna karoseria", en: "Full car body" },
  PREMIUM: { pl: "Pełna karoseria", en: "Full car body" },
  GT3: { pl: "Kokpit Formuły 1", en: "Formula 1 cockpit" },
  MOTION5: { pl: "Platforma ruchu 5DOF", en: "5DOF motion platform" },
  MOTION6: { pl: "Platforma ruchu 6DOF", en: "6DOF motion platform" },
};

export default function Page({ params }: { params: { id: string } }) {
  const l = getLang();
  const s = simById(params.id);
  if (!s) notFound();
  const n = rigNo(s.id);
  const next = RIG_ORDER[n % RIG_ORDER.length];
  const photos = stackPhotos(s.id);
  const clip = SIM_CLIPS[s.id];
  const active = s.status === "ACTIVE";
  const [first, ...rest] = s.name.split(" ");
  const specs: [string, string][] = [
    [tr(l, { pl: "Typ", en: "Type" }), KIND[s.priceGroup][l]],
    [tr(l, { pl: "Ruch", en: "Motion" }), s.dof ? `${s.dof}DOF` : tr(l, { pl: "Statyczne", en: "Static" })],
    [tr(l, { pl: "Tryby jazdy", en: "Driving modes" }), s.modes.map((m) => (m === "drift" ? "Drift" : "Race")).join(" / ")],
    [tr(l, { pl: "Czas jazdy", en: "Session" }), `${BOOKING.durations[0]}–${BOOKING.durations[BOOKING.durations.length - 1]} min`],
    [tr(l, { pl: "Status", en: "Status" }), active ? tr(l, { pl: "Dostępne", en: "Available" }) : tr(l, { pl: "W budowie", en: "Being built" })],
  ];
  return (
    <>
      <div className="wrap page-hero sim-hero">
        <p className="eyebrow">
          <Link href="/oferta">{tr(l, { pl: "Nasze symulatory", en: "Our simulators" })}</Link> / {tr(l, { pl: "Stanowisko", en: "Rig" })} #{n}
        </p>
        <Split as="h1" text={rest.length ? `${first} *${rest.join(" ")}*` : `*${first}*`} />
        <p>
          <Rich text={`${s.body[l]}.`} />
        </p>
        <div className="cta-row" style={{ marginTop: 34 }}>
          {active ? (
            <Cta href={`/rezerwacja?sim=${s.id}`} big>
              {tr(l, { pl: "Zarezerwuj to stanowisko", en: "Book this rig" })}
            </Cta>
          ) : (
            <span className="rig-tag soon">{tr(l, { pl: "Wkrótce w salonie", en: "Coming soon" })}</span>
          )}
          <Cta href="/oferta" ghost>
            {tr(l, { pl: "Wszystkie stanowiska", en: "All rigs" })}
          </Cta>
        </div>
      </div>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap sim-grid">
          {photos.length > 1 ? (
            <div className="sim-stack">
              <PhotoStack photos={photos} n={n} label={s.name} />
            </div>
          ) : (
          <div className="sim-media" data-reveal>
            {clip ? (
              <VideoLoop clip={clip} className="sim-video" label={`${s.name}: ${tr(l, { pl: "nagranie z jazdy", en: "onboard footage" })}`} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.photo} alt={s.name} className="sim-video" style={{ objectFit: "cover", width: "100%", height: "100%" }} />
            )}
            <span className="sim-media-tag">{clip ? "ONBOARD" : tr(l, { pl: "W salonie", en: "In the venue" })}</span>
          </div>
          )}
          <div className="sim-side" data-reveal data-delay={120}>
            <dl className="sim-specs">
              {specs.map(([a, b]) => (
                <div key={a}>
                  <dt>{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
            </dl>
            <p className="eyebrow" style={{ marginTop: 34 }}>{tr(l, { pl: "Cennik tego stanowiska", en: "Pricing for this rig" })}</p>
            <ul className="sim-prices">
              {BOOKING.durations.map((d) => (
                <li key={d}>
                  <span>
                    {d} <small>min</small>
                  </span>
                  <b>{zl(PRICES[s.priceGroup][d])} zł</b>
                </li>
              ))}
            </ul>
            <p className="hint-sm">{tr(l, { pl: "Ceny brutto za jedno stanowisko i jedną osobę. Rękawiczki w cenie.", en: "Gross prices for one rig and one person. Gloves included." })}</p>
          </div>
        </div>
      </section>

      {SIM_STORIES[s.id] && (
        <section className="section">
          <div className="wrap sim-story">
            <div>
              <p className="eyebrow" data-reveal>{SIM_STORIES[s.id].kicker}</p>
              <Split text={SIM_STORIES[s.id].title} className="band-title" />
              {SIM_STORIES[s.id].body.map((p, k) => (
                <p key={k} data-reveal>
                  <Rich text={p} />
                </p>
              ))}
            </div>
            <div className="band-gear" style={{ borderBottom: 0 }} data-reveal>
              <p className="eyebrow" style={{ marginBottom: 16 }}>{tr(l, { pl: "Wyposażenie", en: "Equipment" })}</p>
              <ul style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
                {SIM_STORIES[s.id].gear.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap sim-next">
          <p className="eyebrow">{tr(l, { pl: "Następne stanowisko", en: "Next rig" })}</p>
          <Link href={`/oferta/${next.id}`} className="sim-next-link">
            <span>#{rigNo(next.id)}</span> {next.name} <i aria-hidden="true"><Arrow /></i>
          </Link>
        </div>
      </section>
    </>
  );
}
