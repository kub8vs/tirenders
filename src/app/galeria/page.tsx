import Cta from "@/components/Cta";
import Masonry from "@/components/gallery/Masonry";
import ReelStrip from "@/components/home/ReelStrip";
import Rich from "@/components/Rich";
import Split from "@/components/Split";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "Galeria" };

export default function Page() {
  const l = getLang();
  return (
    <>
      <div className="wrap page-hero">
        <p className="eyebrow" data-reveal>{tr(l, { pl: "Galeria", en: "Gallery" })}</p>
        <Split as="h1" text={tr(l, { pl: "Salon *z bliska.*", en: "The venue *up close.*" })} />
        <p data-reveal>
          <Rich text={tr(l, { pl: "Stanowiska, kokpity i detale prosto z sesji w salonie. *Kliknij zdjęcie,* żeby je powiększyć.", en: "Rigs, cockpits and details straight from our venue shoot. *Tap a photo* to enlarge it." })} />
        </p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap sec-head">
          <p className="eyebrow" data-reveal>{tr(l, { pl: "Rolki", en: "Reels" })}</p>
        </div>
        <ReelStrip lang={l} />
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <p className="eyebrow" data-reveal>{tr(l, { pl: "Zdjęcia", en: "Photos" })}</p>
          </div>
          <Masonry lang={l} />
          <div style={{ marginTop: 50 }} data-reveal>
            <Cta href="/rezerwacja">{tr(l, { pl: "Zarezerwuj jazdę", en: "Book a drive" })}</Cta>
          </div>
        </div>
      </section>
    </>
  );
}
