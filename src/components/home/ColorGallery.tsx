// Galeria w dwóch taśmach jadących w przeciwne strony, zdjęcia w naturalnych kolorach.
// Zdjęcia z salonu (grudzień 2026) przemieszane z ekipą i autami Tirenders.
const F = (n: string) => `/img/foto/${n}.webp`;
const ROW_A = ["salon-m4-ekrany", "supra-nad-symulatorem", "salon-370z", "kokpit-symulator", "salon-otwarcie-goscie", "baltic-supra", "salon-platformy-ruchu", "drift-m3", "salon-logo-ty-nie-grasz", "ekipa-tirenders", "salon-ekipa", "supra-2real"].map(F);
const ROW_B = ["salon-e46-kokpit", "m4-noc", "salon-grafika-maska", "silnik-m", "salon-strefa-370z", "baltic-supra-2", "salon-kierownica-bmw", "drift-czarne-m", "salon-platforma-6dof", "wiszaca-supra", "salon-370z-tyl", "symulator-transport"].map(F);

function Row({ imgs, reverse, offset }: { imgs: string[]; reverse?: boolean; offset: number }) {
  const items = [...imgs, ...imgs];
  return (
    <div className={`cg-row ${reverse ? "rev" : ""}`}>
      <div className="cg-track">
        {items.map((src, i) => (
          <figure key={i} className={`cg-item ${(i + offset) % 3 === 0 ? "wide" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
          </figure>
        ))}
      </div>
    </div>
  );
}

export default function ColorGallery() {
  return (
    <div className="cg">
      <Row imgs={ROW_A} offset={0} />
      <Row imgs={ROW_B} reverse offset={3} />
    </div>
  );
}
