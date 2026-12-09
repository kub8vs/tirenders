import Cta from "@/components/Cta";
import Manifesto from "@/components/Manifesto";
import Marquee from "@/components/Marquee";
import Rich from "@/components/Rich";
import { ONAS, ONAS_END, ONAS_LEAD } from "@/content/onas";
import { SITE } from "@/config/site";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "O nas" };

const NUMBERS = [
  ["7", { pl: "stanowisk", en: "rigs" }],
  ["3", { pl: "platformy ruchu", en: "motion platforms" }],
  ["3", { pl: "prawdziwe karoserie", en: "real car bodies" }],
  ["0", { pl: "nudy", en: "boredom" }],
] as const;

export default function Page() {
  const l = getLang();
  return (
    <>
      <section className="about-hero">
        <div className="wrap">
          <p className="eyebrow" data-reveal>{tr(l, { pl: "O nas", en: "About" })}</p>
          <Manifesto autoplay text={tr(l, { pl: "Ty nie grasz. Ty prowadzisz.", en: "You don't play. You drive." })} />
          <p className="about-lead" data-reveal>
            <Rich text={tr(l, { pl: ONAS_LEAD, en: "Tirenders: a group of friends who *breathe cars.*" })} />
          </p>
        </div>
        <div className="about-collage" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/foto/supra-2real.webp" alt="" data-parallax="0.25" className="c1" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/foto/drift-pod-supra.webp" alt="" data-parallax="-0.15" className="c2" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/foto/salon-370z.webp" alt="" data-parallax="0.4" className="c3" />
        </div>
      </section>

      <Marquee items={tr(l, { pl: ["Tirenders", "2Real Simracing", "Warszawa", "Lights out"], en: ["Tirenders", "2Real Simracing", "Warsaw", "Lights out"] })} tone="red" />

      <section className="section">
        <div className="wrap story">
          {ONAS.map((c) => (
            <article className={`chapter ${c.img ? "has-img" : ""}`} key={c.n}>
              <div className="chapter-head" data-reveal>
                <span className="chapter-n">{c.n}</span>
                <h2>{c.title}</h2>
              </div>
              <div className="chapter-body">
                {c.body.map((p, i) => (
                  <p key={i} data-reveal data-delay={i * 60}>
                    <Rich text={p} />
                  </p>
                ))}
                {c.img && (
                  <figure data-reveal>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.img} alt="" loading="lazy" decoding="async" />
                  </figure>
                )}
              </div>
            </article>
          ))}
          <p className="story-end" data-reveal>
            <Rich text={ONAS_END} />
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap nums">
          {NUMBERS.map(([n, label]) => (
            <div className="num" key={n + label.pl} data-reveal>
              <b data-count={n}>{n}</b>
              <span>{label[l]}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="wrap socials">
          <p className="eyebrow" data-reveal>{tr(l, { pl: "Śledź nas", en: "Follow us" })}</p>
          {[
            ["@tirenders_", SITE.instagram.tirenders],
            ["@2realsimracing", SITE.instagram.salon],
            ["@x.himera", SITE.instagram.himera],
          ].map(([h, url]) => (
            <a key={h} href={url} target="_blank" rel="noreferrer" className="social-link" data-reveal>
              <span>{h}</span>
              <i aria-hidden="true">↗</i>
            </a>
          ))}
          <p style={{ color: "var(--muted)", marginTop: 30 }} data-reveal>
            {SITE.address ?? tr(l, { pl: "Warszawa. Dokładny adres ogłosimy przed otwarciem.", en: "Warsaw. Exact address announced before opening." })}
          </p>
          <div style={{ marginTop: 30 }} data-reveal>
            <Cta href="/rezerwacja">{tr(l, { pl: "Zarezerwuj już teraz", en: "Book now" })}</Cta>
          </div>
        </div>
      </section>
    </>
  );
}
