"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";

export type NavGroup = { title: string; items: [href: string, label: string][] };

export default function PanelShell({ groups, email, role, children }: { groups: NavGroup[]; email: string; role: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  // Komputer: lewe menu można schować (zapamiętane w przeglądarce).
  const [hide, setHide] = useState(false);
  useEffect(() => setHide(localStorage.getItem("adm-hide") === "1"), []);
  const toggle = () => {
    localStorage.setItem("adm-hide", hide ? "0" : "1");
    setHide(!hide);
  };
  // Wyjście: wylogowanie i powrót na stronę główną.
  const exit = () => signOut({ callbackUrl: "/" });
  // Najdłuższy pasujący adres jest aktywny (żeby /panel nie świecił się na każdej podstronie).
  const all = groups.flatMap((g) => g.items.map(([h]) => h));
  const active = all.filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
  return (
    <div className={`adm${hide ? " hide" : ""}`}>
      <button type="button" className="adm-fold" onClick={toggle} aria-label={hide ? "Pokaż menu" : "Schowaj menu"} title={hide ? "Pokaż menu" : "Schowaj menu"}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M9 4v16" />
          {hide ? <path d="M13 10l2 2-2 2" /> : <path d="M15 10l-2 2 2 2" />}
        </svg>
        <span>{hide ? "Menu" : "Schowaj"}</span>
      </button>
      <div className="adm-top">
        <Link href="/panel"><img src="/img/2real-logo-sm.webp" alt="2Real Simracing" width={520} height={180} /></Link>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={exit}>Wyjdź</button>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="adm-side">{open ? "Zamknij" : "Menu"}</button>
        </div>
      </div>
      <aside id="adm-side" className={`adm-side${open ? " open" : ""}`}>
        <Link href="/panel" className="adm-brand">
          <img src="/img/2real-logo-sm.webp" alt="2Real Simracing by Tirenders" width={520} height={180} />
          <small>panel</small>
        </Link>
        <nav className="adm-nav">
          {groups.map((g) => (
            <div key={g.title}>
              <h4>{g.title}</h4>
              {g.items.map(([href, label]) => (
                <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>{label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-me">
          {email}
          <small>{role}</small>
          <button type="button" className="adm-exit" onClick={exit}>Wyjdź z panelu</button>
        </div>
      </aside>
      <div className="adm-main">{children}</div>
    </div>
  );
}
