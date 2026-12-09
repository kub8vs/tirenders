import Cta from "@/components/Cta";
import Hero from "@/components/hero/Hero";
import ColorGallery from "@/components/home/ColorGallery";
import ReelStrip from "@/components/home/ReelStrip";
import HowTrack from "@/components/home/HowTrack";
import SalonMap from "@/components/SalonMap";
import RigCards from "@/components/home/RigCards";
import Manifesto from "@/components/Manifesto";
import Marquee from "@/components/Marquee";
import PriceTable from "@/components/PriceTable";
import Rich from "@/components/Rich";
import Split from "@/components/Split";
import VideoLoop from "@/components/VideoLoop";
import { REEL } from "@/config/media";
import { getDict, getLang, tr } from "@/lib/i18n";

export default function Home() {
  const d = getDict();
  const l = getLang();
  const h = d.home;
  return (
    <>
      <Hero t={d.hero} />

      <section className="section rigs-section" id="start">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{h.rigsEyebrow}</p>
            <Split text={h.rigsTitle} className="sec-title" />
            <p className="sec-lead" data-reveal>
              <Rich text={h.rigsLead} />
            </p>
          </div>
          <RigCards lang={l} soon={h.soon} from={h.from} />
        </div>
      </section>

      <section className="section">
        <div className="wrap split map-split">
          <div className="sec-head" style={{ marginBottom: 0 }}>
            <p className="eyebrow" data-reveal>{tr(l, { pl: "Jak dojechać", en: "Getting here" })}</p>
            <Split text={tr(l, { pl: "Postępu 11, *Warszawa.*", en: "Postępu 11, *Warsaw.*" })} className="sec-title" />
            <p className="sec-lead" data-reveal>
              <Rich text={tr(l, { pl: "Z *Marynarskiej* w Postępu i w bramę. Parking za salonem, wejście od ulicy i od parkingu. Kliknij *Wyznacz trasę*, poprowadzi Cię prosto na parking.", en: "From *Marynarska* into Postępu and through the gate. Parking behind the venue, entrance from the street or the car park. Tap *Directions* to go straight to the parking." })} />
            </p>
            <div data-reveal>
              <Cta href="/jak-dojechac" ghost>
                {tr(l, { pl: "Pełny dojazd", en: "Full directions" })}
              </Cta>
            </div>
          </div>
          <div data-reveal>
            <SalonMap size="mini" lang={l} />
          </div>
        </div>
      </section>

      <section className="section manifesto-section">
        <div className="bg-video" aria-hidden="true">
          <VideoLoop clip={REEL} className="bg-video-el" />
        </div>
        <div className="wrap">
          <p className="eyebrow" data-reveal style={{ marginBottom: 28 }}>
            Tirenders × 2Real Simracing
          </p>
          <Manifesto text={h.manifesto} />
          <p className="manifesto-body" data-reveal>
            <Rich text={h.manifestoBody} />
          </p>
        </div>
      </section>

      <Marquee items={tr(l, { pl: ["Lights out", "6DOF", "Prawdziwe karoserie", "Warszawa", "Ty prowadzisz", "Od 11.12"], en: ["Lights out", "6DOF", "Real car bodies", "Warsaw", "You drive", "From 11 Dec"] })} tone="red" />

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{h.reelEyebrow}</p>
            <Split text={h.reelTitle} className="sec-title" />
          </div>
        </div>
        <ReelStrip lang={l} />
      </section>

      <section className="section how-section">
        <div className="wrap">
          <div className="sec-head" style={{ marginBottom: 0 }}>
            <p className="eyebrow" data-reveal>{h.howEyebrow}</p>
            <Split text={h.howTitle} className="sec-title" />
          </div>
        </div>
        <HowTrack steps={h.steps} label={tr(l, { pl: "punkt kontrolny", en: "checkpoint" })} />
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{h.pricingEyebrow}</p>
            <Split text={h.pricingTitle} className="sec-title" />
          </div>
          <div data-reveal>
            <PriceTable lang={l} />
          </div>
          <div style={{ marginTop: 36 }} data-reveal>
            <Cta href="/cennik" ghost>
              {h.pricingCta}
            </Cta>
          </div>
        </div>
      </section>

      <section className="section gallery-section">
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{h.galleryEyebrow}</p>
            <Split text={h.galleryTitle} className="sec-title" />
          </div>
        </div>
        <ColorGallery />
      </section>

      <section className="section">
        <div className="wrap split">
          <div className="sec-head" style={{ marginBottom: 0 }}>
            <p className="soon-badge" data-reveal>
              <i aria-hidden="true" />
              Coming soon
            </p>
            <p className="eyebrow" data-reveal>{h.shopEyebrow}</p>
            <Split text={h.shopTitle} className="sec-title" />
            <p className="sec-lead" data-reveal>
              <Rich text={h.shopLead} />
            </p>
            <div data-reveal>
              <Cta href="/sklep">{h.shopCta}</Cta>
            </div>
          </div>
          <div className="shop-pair">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/foto/merch-tirenders.webp" alt="Koszulka Tirenders" loading="lazy" data-parallax="0.12" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/himera/wkrotce-dostepne-g0.jpg" alt="Kominiarka Himery" loading="lazy" data-parallax="-0.12" />
          </div>
        </div>
      </section>

      <Marquee items={tr(l, { pl: ["Zarezerwuj", "Wsiadaj", "Zapnij pasy", "Lights out"], en: ["Book", "Get in", "Buckle up", "Lights out"] })} tone="outline" reverse />

      <section className="section final">
        <div className="wrap" style={{ display: "grid", justifyItems: "center", gap: 26 }}>
          <Split text={h.finalTitle} />
          <p data-reveal>
            <Rich text={h.finalLead} />
          </p>
          <div data-reveal>
            <Cta href="/rezerwacja" big>
              {d.hero.cta}
            </Cta>
          </div>
        </div>
      </section>
    </>
  );
}
