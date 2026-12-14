import { Duration, groupPercent, priceFor, promoPercent, simById } from "@/config/site";
import { prisma } from "./db";
import { usableVoucher, voucherCover } from "./vouchers";

export const gr = (pln: number) => Math.round(pln * 100);
export const pln = (grosze: number, locale = "pl") =>
  new Intl.NumberFormat(locale === "en" ? "en-GB" : "pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: grosze % 100 ? 2 : 0 }).format(grosze / 100);

export async function findDiscount(code?: string | null, now = new Date(), panel = false) {
  if (!code) return null;
  const c = await prisma.discountCode.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!c || !c.active) return null;
  if (c.panelOnly && !panel) return null; // kod tylko dla obsługi w panelu
  if (c.validFrom && c.validFrom > now) return null;
  if (c.validTo && c.validTo < now) return null;
  if (c.maxUses != null && c.uses >= c.maxUses) return null;
  return c;
}

/**
 * Wycena jednego lub kilku stanowisk na ten sam termin.
 * Rabat automatyczny (promocja otwarcia albo grupowy) i kod rabatowy sumują się, jeśli kod ma „stacks”
 * (kub 11.12: −20% + kod −10% = −30%); kod bez tej opcji: liczy się większy z rabatów.
 */
export async function quote(simulatorIds: string[], duration: number, code?: string | null, day?: string | null, panel = false) {
  const sims = simulatorIds.map((id) => simById(id));
  if (!sims.length || sims.some((s) => !s)) throw new Error("sim");
  const lists = sims.map((s) => gr(priceFor(s!.priceGroup, duration as Duration)));
  const list = lists.reduce((a, b) => a + b, 0);
  const gp = groupPercent(sims.length, duration);
  const pp = promoPercent(day);
  // w dni promocji otwarcia zawsze dokładnie jej procent, niezależnie od liczby stanowisk (kub 9.12)
  const promo = pp > 0;
  const percent = promo ? pp : gp;
  const groupDiscount = Math.round((list * percent) / 100);
  const d = await findDiscount(code, new Date(), panel);
  let codeDiscount = 0;
  if (d?.percent) codeDiscount = Math.round((list * d.percent) / 100);
  else if (d?.amountOff) codeDiscount = Math.min(d.amountOff, list - 100);
  // kod z opcją „sumuje się” dodaje się do promocji/rabatu grupowego; bez niej liczy się większy rabat
  const stacks = d?.stacks !== false;
  const useCode = codeDiscount > 0 && (stacks || codeDiscount > groupDiscount);
  const autoOn = stacks || !useCode;
  const raw = Math.min((autoOn ? groupDiscount : 0) + (useCode ? codeDiscount : 0), list - 100 * lists.length);
  // rabat rozkładamy proporcjonalnie na stanowiska; sam rabat automatyczny zaokrąglamy do pełnych złotych
  const items = lists.map((l, i) => {
    const exact = (raw * l) / list;
    const part = useCode ? Math.round(exact) : Math.round(exact / 100) * 100;
    return { simulatorId: simulatorIds[i], list: l, discount: part, total: l - part };
  });
  const discount = items.reduce((a, x) => a + x.discount, 0);
  // Voucher podarunkowy (ten sam formularz co kod rabatowy): pokrywa część albo całość ceny po rabatach.
  let voucher: { code: string; kind: string; amount: number; error: string | null } | null = null;
  const vItems = items.map((x) => ({ ...x, voucher: 0 }));
  if (!d && code) {
    const u = await usableVoucher(code);
    if (u?.error) voucher = { code: u.v.code, kind: u.v.kind, amount: 0, error: u.error };
    else if (u) {
      const c = voucherCover(u.v, items, duration);
      c.cover.forEach((v, i) => {
        vItems[i].voucher = v;
        vItems[i].total -= v;
      });
      voucher = { code: u.v.code, kind: u.v.kind, amount: c.cover.reduce((a, b) => a + b, 0), error: c.error };
    }
  }
  const vAmount = voucher?.amount ?? 0;
  return { list, discount, total: list - discount - vAmount, code: d?.code ?? (voucher && !voucher.error ? voucher.code : null), codeApplied: useCode, codePercent: useCode ? d?.percent ?? 0 : 0, groupPercent: autoOn ? percent : 0, promo: autoOn && promo && percent > 0, items: vItems, voucher };
}

export function netOf(gross: number, vat: number) {
  const net = Math.round(gross / (1 + vat / 100));
  return { net, vat: gross - net };
}
