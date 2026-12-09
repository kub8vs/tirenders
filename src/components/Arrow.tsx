/** Cienka strzałka SVG w stylu strony (zamiast znaków ↗ → ← ▶). Kolor = kolor tekstu. */
type Dir = "right" | "left" | "out" | "play";
const PATHS: Record<Exclude<Dir, "play">, string> = {
  right: "M4 12h15M13 6l6 6-6 6",
  left: "M20 12H5M11 6l-6 6 6 6",
  out: "M7 17L17 7M8.5 7H17v8.5",
};
export default function Arrow({ dir = "right", size = "1em", className }: { dir?: Dir; size?: number | string; className?: string }) {
  return (
    <svg className={"arw" + (className ? " " + className : "")} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
      style={{ display: "inline-block", verticalAlign: "-0.14em", flex: "none" }}>
      {dir === "play"
        ? <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
        : <path d={PATHS[dir]} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
