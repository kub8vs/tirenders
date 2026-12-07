import Cta from "@/components/Cta";
import Rich from "@/components/Rich";
import Split from "@/components/Split";
import type { SimStory } from "@/content/sims";
import Odometer from "./Odometer";

// Jedno auto jako szeroki pas: zdjęcie, historia, „co czeka na Ciebie”, duże liczby i rezerwacja.
export default function CarBand({ id, n, story, photo, flip }: { id: string; n: number; story: SimStory; photo: string; flip?: boolean }) {
  return (
    <article className={`band ${flip ? "flip" : ""}`} id={id}>
      <div className="band-media" data-reveal>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" loading="lazy" decoding="async" />
        <span className="band-n">#{n}</span>
      </div>
      <div className="band-text">
        <p className="eyebrow" data-reveal>{story.kicker}</p>
        <Split text={story.title} className="band-title" />
        {story.body.map((p, i) => (
          <p key={i} className="band-p" data-reveal data-delay={i * 80}>
            <Rich text={p} />
          </p>
        ))}
        {id === "bmw-e46" ? (
          <div data-reveal style={{ margin: "26px 0 6px" }}>
            <Odometer value={30000} label="km" />
          </div>
        ) : story.facts ? (
          <dl className="band-facts" data-reveal>
            {story.facts.map(([a, b]) => (
              <div key={b}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <details className="band-gear" data-reveal>
          <summary>Co czeka na Ciebie w środku <i aria-hidden="true">+</i></summary>
          <ul>
            {story.gear.map((g) => <li key={g}>{g}</li>)}
          </ul>
        </details>
        <div data-reveal style={{ marginTop: 26 }}>
          <Cta href={`/rezerwacja?sim=${id}`}>{story.cta}</Cta>
        </div>
      </div>
    </article>
  );
}
