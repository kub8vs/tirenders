// Przewijająca się taśma haseł (jak banery przy torze). Dwie kopie dla płynnej pętli.
export default function Marquee({ items, reverse, tone = "light" }: { items: string[]; reverse?: boolean; tone?: "light" | "red" | "outline" }) {
  // cienka czerwona taśma ma mały tekst: powtarzamy hasła, żeby rząd był szerszy niż ekran i pętla się nie urywała
  const list = tone === "red" ? [...items, ...items, ...items, ...items] : items;
  const row = (
    <span className="mq-row">
      {list.map((t, i) => (
        <span key={i}>
          {t}
          <i aria-hidden="true">✦</i>
        </span>
      ))}
    </span>
  );
  return (
    <div className={`marquee ${tone} ${reverse ? "rev" : ""}`} aria-hidden="true">
      <div className="mq-track">
        {row}
        {row}
      </div>
    </div>
  );
}
