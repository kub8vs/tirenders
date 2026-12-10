"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Kółko z kalendarzem w prawym dolnym rogu na każdej podstronie: prowadzi prosto do rezerwacji. */
export default function BookFab({ label, short }: { label: string; short: string }) {
  const path = usePathname();
  if (path.startsWith("/panel") || path.startsWith("/rezerwacja") || path.startsWith("/zaplac")) return null;
  return (
    <Link href="/rezerwacja" className="book-fab" aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
        <path d="M8.5 14.5l2.2 2.2 4.8-4.8" />
      </svg>
      <small className="fab-txt">{short}</small>
      <span className="fab-tip">{label}</span>
    </Link>
  );
}
