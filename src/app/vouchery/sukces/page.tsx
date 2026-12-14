import Link from "next/link";
import { prisma } from "@/lib/db";
import { getLang, tr } from "@/lib/i18n";
import { syncVoucher, voucherTitle } from "@/lib/vouchers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Voucher kupiony", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: { v?: string } }) {
  const l = getLang();
  let v = searchParams.v ? await prisma.voucher.findUnique({ where: { id: searchParams.v } }) : null;
  if (v) v = await syncVoucher(v).catch(() => v);
  const paid = v && v.status !== "PENDING" && v.status !== "CANCELLED";
  return (
    <div className="wrap" style={{ paddingTop: "clamp(130px, 13vw, 180px)", paddingBottom: 120, maxWidth: 720 }}>
      <p className="eyebrow">{tr(l, { pl: "Vouchery", en: "Gift vouchers" })}</p>
      {!v ? (
        <h1 className="sec-title">{tr(l, { pl: "Nie znaleźliśmy vouchera.", en: "Voucher not found." })}</h1>
      ) : paid ? (
        <>
          <h1 className="sec-title">{tr(l, { pl: "Gotowe! Voucher jest aktywny.", en: "Done! The voucher is active." })}</h1>
          <p style={{ color: "var(--muted)" }}>
            {tr(l, { pl: `Wysłaliśmy go na ${v.buyerEmail} (PDF w załączniku). Sprawdź też spam.`, en: `We sent it to ${v.buyerEmail} (PDF attached). Check spam too.` })}
          </p>
          <div className="v-code">
            <small>{tr(l, { pl: "Kod vouchera", en: "Voucher code" })}</small>
            <b>{v.code}</b>
            <span>{tr(l, { pl: `Dla ${v.recipient} · ${voucherTitle(v)}`, en: `For ${v.recipient} · ${voucherTitle(v)}` })}</span>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 24 }}>
            <a className="btn-white" href={`/api/vouchers/${v.id}/pdf`} target="_blank" style={{ height: 52, padding: "0 24px" }}>{tr(l, { pl: "Pobierz PDF", en: "Download PDF" })}</a>
            <Link className="btn-ghost" href={`/rezerwacja?voucher=${encodeURIComponent(v.code)}`} style={{ height: 52, padding: "0 24px" }}>{tr(l, { pl: "Zarezerwuj z voucherem", en: "Book with the voucher" })}</Link>
          </div>
        </>
      ) : (
        <>
          <h1 className="sec-title">{tr(l, { pl: "Czekamy na potwierdzenie płatności.", en: "Waiting for payment confirmation." })}</h1>
          <p style={{ color: "var(--muted)" }}>{tr(l, { pl: "Zwykle trwa to kilka sekund. Odśwież stronę za chwilę. Voucher przyjdzie też mailem.", en: "Usually takes a few seconds. Refresh shortly. The voucher will also arrive by email." })}</p>
          <meta httpEquiv="refresh" content="5" />
        </>
      )}
    </div>
  );
}
