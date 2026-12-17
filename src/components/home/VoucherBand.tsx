import Link from "next/link";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/content/dict";

export default function VoucherBand({ lang }: { lang: Lang }) {
  const t = tr(lang, {
    pl: { kicker: "Nowość", title: "Vouchery są już do kupienia", lead: "Idealny prezent na święta, urodziny, imieniny albo dla firmy. Kupujesz online, a imienny voucher z życzeniami przychodzi od razu mailem jako PDF do wydruku. Voucher fizyczny kupisz też na miejscu w naszym salonie.", cta: "Kup voucher", note: "Na wybrany symulator albo na dowolną kwotę · ważny 12 miesięcy", alt: "Voucher podarunkowy 2Real Simracing" },
    en: { kicker: "New", title: "Gift vouchers are here", lead: "The perfect gift for Christmas, birthdays or your team. Buy online and get a personalised voucher with your wishes by email, ready to print. A physical voucher is also available at our venue.", cta: "Buy a voucher", note: "For a chosen rig or any amount · valid 12 months", alt: "2Real Simracing gift voucher" },
  });
  return (
    <section className="vband">
      <div className="wrap vband-in">
        <div className="vband-txt">
          <span className="vband-k">{t.kicker}</span>
          <h2>{t.title}</h2>
          <p>{t.lead}</p>
          <div className="vband-row">
            <Link href="/vouchery" className="btn-white">{t.cta}</Link>
            <small>{t.note}</small>
          </div>
        </div>
        <Link href="/vouchery" className="vband-img" aria-label={t.cta}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/voucher-przod.webp" alt={t.alt} loading="lazy" />
        </Link>
      </div>
      <style>{`
        .vband { padding-block: clamp(56px, 8vw, 110px); border-block: 1px solid var(--line-2, rgba(255,255,255,.1)); background: radial-gradient(60% 80% at 85% 50%, rgba(225,29,42,.16), transparent 70%); }
        .vband-in { display: grid; grid-template-columns: 1.05fr 1fr; gap: clamp(28px, 5vw, 80px); align-items: center; }
        .vband-k { display: inline-block; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: #e11d2a; margin-bottom: 14px; }
        .vband h2 { font-size: clamp(32px, 4.4vw, 64px); line-height: 1.02; letter-spacing: -.03em; margin: 0 0 18px; }
        .vband p { color: var(--muted, #aaa); font-size: clamp(15px, 1.3vw, 18px); line-height: 1.55; max-width: 520px; margin: 0 0 28px; }
        .vband-row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; }
        .vband-row small { color: var(--muted, #aaa); font-size: 13px; }
        .vband-img { display: block; transform: rotate(-3deg); transition: transform .5s cubic-bezier(.2,.8,.2,1); }
        .vband-img:hover { transform: rotate(-1deg) translateY(-4px); }
        .vband-img img { width: 100%; height: auto; display: block; border-radius: 10px; box-shadow: 0 30px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08); }
        @media (max-width: 820px) { .vband-in { grid-template-columns: 1fr; } .vband-img { order: -1; max-width: 460px; } }
      `}</style>
    </section>
  );
}
