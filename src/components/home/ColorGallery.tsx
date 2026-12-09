// Galeria w dwóch taśmach jadących w przeciwne strony.
// Zdjęcia z sesji w salonie (9.12.2026), stanowiska i detale na zmianę.
const F = (n: string) => `/img/sesja/s${n}.webp`;
const ROW_A = ["07094", "07929", "08417", "07797", "07506", "08244", "07618", "08399", "07352", "08054", "07746", "08448"].map(F);
const ROW_B = ["07861", "08139", "07713", "07880", "08334", "07493", "08064", "07763", "08286", "07658", "08428", "07940"].map(F);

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
