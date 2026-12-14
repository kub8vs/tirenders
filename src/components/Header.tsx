"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import type { Dict, Lang } from "@/content/dict";
import { OPENING_PROMO } from "@/config/site";

export default function Header({ t, lang }: { t: Dict; lang: Lang }) {
  const path = usePathname();
  const router = useRouter();
  const { data } = useSession();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  // Otwarte menu na telefonie: strona pod spodem się nie przewija
  useEffect(() => {
    const html = document.documentElement;
    if (!open) return;
    const y = window.scrollY;
    const prev = [html.style.overflow, document.body.style.overflow, document.body.style.position, document.body.style.top, document.body.style.width];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${y}px`;
    document.body.style.width = "100%";
    return () => {
      [html.style.overflow, document.body.style.overflow, document.body.style.position, document.body.style.top, document.body.style.width] = prev;
      window.scrollTo(0, y);
    };
  }, [open]);
  // Na stronie głównej logo w nagłówku pojawia się dopiero po zjechaniu poniżej intro (żeby nie było dwóch logo naraz)
  useEffect(() => {
    const html = document.documentElement;
    const home = path === "/";
    html.dataset.home = home ? "1" : "0";
    if (!home) {
      html.dataset.scrolled = "1";
      return;
    }
    const on = () => {
      html.dataset.scrolled = window.scrollY > window.innerHeight * 0.55 ? "1" : "0";
      if (window.scrollY > 80 && html.dataset.intro === "on") html.dataset.intro = "off";
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [path]);

  const links: [string, string][] = [
    ["/", t.nav.home],
    ["/oferta", t.nav.offer],
    ["/cennik", t.nav.pricing],
    ["/rezerwacja", t.nav.booking],
    ["/vouchery", t.nav.vouchers],
    ["/sklep", t.nav.shop],
    ["/galeria", t.nav.gallery],
    ["/o-nas", t.nav.about],
    ["/faq", t.nav.faq],
    ["/jak-dojechac", t.nav.directions],
  ];
  const cur = (href: string) => (path === href || (href !== "/" && path.startsWith(href + "/")) ? "page" : undefined);
  const switchLang = () => {
    document.cookie = `lang=${lang === "pl" ? "en" : "pl"}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  // pasek promocji na otwarcie: widoczny do końca ostatniego dnia promocji, nie w panelu
  const promoOn = !path.startsWith("/panel") && Date.now() < new Date(`${OPENING_PROMO.to}T23:59:59+01:00`).getTime();
  useEffect(() => {
    if (promoOn) document.documentElement.dataset.promo = "1";
    else delete document.documentElement.dataset.promo;
  }, [promoOn]);
  if (path.startsWith("/panel")) return null;
  const promoItems = lang === "pl"
    ? ["Otwarcie 11–13 grudnia", "Wszystko −20%", "Rabat nalicza się sam", "Zarezerwuj jazdę"]
    : ["Grand opening 11–13 December", "Everything −20%", "Applied automatically", "Book a drive"];
  const promoRow = (
    <span className="pt-row">
      {[...promoItems, ...promoItems].map((t, i) => (
        <span key={i}>{t}<i aria-hidden="true">✦</i></span>
      ))}
    </span>
  );

  return (
    <>
      {promoOn && (
        <Link href="/rezerwacja" className="promo-ticker" aria-label={promoItems.slice(0, 2).join(": ")}>
          <span className="pt-track" aria-hidden="true">{promoRow}{promoRow}</span>
        </Link>
      )}
      <header className="site-header" data-header>
        <Link href="/" className="logo" aria-label="Tirenders, strona główna">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/2real-logo-sm.webp" alt="2Real Simracing by Tirenders" width={520} height={180} />
        </Link>
        <nav className="nav-pill" aria-label="Główna nawigacja">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={cur(href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="head-right">
          <button className="lang" type="button" onClick={switchLang} aria-label={lang === "pl" ? "Switch to English" : "Przełącz na polski"}>
            {lang === "pl" ? "EN" : "PL"}
          </button>
          <Link href={data?.user ? "/konto" : "/konto/logowanie"} className="btn-white acct-pill">
            {data?.user ? t.account.account : t.account.signIn}
          </Link>
          <button className="burger" type="button" aria-expanded={open} aria-controls="mnav" aria-label="Menu" onClick={() => setOpen(!open)}>
            <i />
            <i />
          </button>
        </div>
      </header>
      <nav id="mnav" className={`mobile-nav ${open ? "open" : ""}`} aria-hidden={!open}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={cur(href)} tabIndex={open ? 0 : -1}>
            {label}
          </Link>
        ))}
        <Link href={data?.user ? "/konto" : "/konto/logowanie"} tabIndex={open ? 0 : -1}>
          {data?.user ? t.account.account : t.account.signIn}
        </Link>
      </nav>
    </>
  );
}
