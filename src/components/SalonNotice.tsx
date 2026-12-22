import { publicMessages } from "@/lib/closures";

/** Komunikat z panelu → Zamknięcie salonu (np. „24–26.12 salon zamknięty, wesołych świąt!”). */
export default async function SalonNotice({ style }: { style?: React.CSSProperties }) {
  const list = await publicMessages().catch(() => [] as string[]);
  if (!list.length) return null;
  return (
    <div className="salon-notice" role="status" style={style}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </svg>
      <div>{list.map((m) => <p key={m}>{m}</p>)}</div>
    </div>
  );
}
