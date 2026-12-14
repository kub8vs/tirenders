import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import type { Voucher } from "@prisma/client";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { SITE, simById } from "@/config/site";
import { appUrl } from "./templates";

// Voucher do druku: A4 poziomo, grafika 2Real (czarne tło, czerwone akcenty, zdjęcie stanowiska z sesji).
const DIR = path.join(process.cwd(), "assets", "voucher");
const file = (n: string) => readFile(path.join(DIR, n));

const W = 841.89;
const H = 595.28;
const RED = rgb(1, 0.165, 0.165);
const WHITE = rgb(1, 1, 1);
const GREY = rgb(0.62, 0.62, 0.62);
const DIM = rgb(0.4, 0.4, 0.4);

const fmtDate = (d: Date) => new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" }).format(d);

/** Zawija tekst do szerokości; zwraca linie. */
function wrap(text: string, font: PDFFont, size: number, max: number) {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) > max && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

/** Największy rozmiar, przy którym tekst mieści się w szerokości. */
const fit = (t: string, font: PDFFont, size: number, max: number, min = 18) => {
  let s = size;
  while (s > min && font.widthOfTextAtSize(t, s) > max) s -= 1;
  return s;
};

/** Tekst z rozstrzeleniem liter (pdf-lib nie ma characterSpacing). */
function spaced(page: PDFPage, text: string, o: { x: number; y: number; size: number; font: PDFFont; color: ReturnType<typeof rgb>; spacing: number }) {
  let x = o.x;
  for (const ch of text) {
    page.drawText(ch, { x, y: o.y, size: o.size, font: o.font, color: o.color });
    x += o.font.widthOfTextAtSize(ch, o.size) + o.spacing;
  }
}

function lights(page: PDFPage, x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    page.drawCircle({ x: x + i * 13, y, size: 7, color: RED, opacity: 0.25 });
    page.drawCircle({ x: x + i * 13, y, size: 4, color: RED });
  }
}

export async function voucherPdf(v: Voucher) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Voucher 2Real Simracing ${v.code}`);
  doc.setAuthor(SITE.salon);
  const [reg, semi, bold, ital, logoPng, bgJpg] = await Promise.all([
    file("Inter-Regular.ttf"),
    file("Inter-SemiBold.ttf"),
    file("Inter-ExtraBoldItalic.ttf"),
    file("Inter-Italic.ttf"),
    file("logo.png"),
    file(`bg-${v.kind === "SIM" && v.simulatorId ? v.simulatorId : "kwota"}.jpg`).catch(() => file("bg-kwota.jpg")),
  ]);
  const fR = await doc.embedFont(reg, { subset: true });
  const fS = await doc.embedFont(semi, { subset: true });
  const fB = await doc.embedFont(bold, { subset: true });
  const fI = await doc.embedFont(ital, { subset: true });
  const logo = await doc.embedPng(logoPng);
  const bg = await doc.embedJpg(bgJpg);
  const page = doc.addPage([W, H]);

  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0, 0, 0) });
  page.drawImage(bg, { x: 0, y: 0, width: W, height: H });
  // pasek u góry jak w mailach: czerwony w pomarańcz
  for (let i = 0; i < 40; i++) page.drawRectangle({ x: (W / 40) * i, y: H - 5, width: W / 40 + 0.5, height: 5, color: rgb(1, 0.165 + (0.54 - 0.165) * (i / 39), 0.165 * (1 - i / 39)) });

  const L = 54;
  const colW = 430;
  const lw = 150;
  page.drawImage(logo, { x: L, y: H - 44 - (lw * logo.height) / logo.width, width: lw, height: (lw * logo.height) / logo.width });

  let y = H - 132;
  lights(page, L + 4, y + 4);
  spaced(page, "VOUCHER PODARUNKOWY DLA", { x: L + 76, y, size: 10, font: fS, color: GREY, spacing: 2.6 });

  // Dla kogo
  y -= 52;
  const who = v.recipient.toUpperCase();
  const whoSize = fit(who, fB, 44, colW, 24);
  page.drawText(who, { x: L, y, size: whoSize, font: fB, color: WHITE });

  // Co obejmuje
  y -= 50;
  if (v.kind === "SIM") {
    const sim = simById(v.simulatorId ?? "");
    const t1 = `${v.durationMin} MIN JAZDY`;
    page.drawText(t1, { x: L, y, size: 34, font: fB, color: RED });
    y -= 26;
    page.drawText(`${sim?.name ?? "Symulator"}${sim?.dof ? ` · platforma ruchu ${sim.dof}DOF` : ""}`, { x: L, y, size: 15, font: fS, color: WHITE });
  } else {
    page.drawText(`${(v.value / 100).toFixed(0)} ZŁ`, { x: L, y: y - 6, size: 52, font: fB, color: RED });
    y -= 30;
    page.drawText("do wykorzystania na dowolne stanowisko", { x: L + fB.widthOfTextAtSize(`${(v.value / 100).toFixed(0)} ZŁ`, 52) + 14, y: y + 30, size: 12, font: fR, color: GREY });
  }

  // Życzenia
  if (v.message) {
    y -= 40;
    const lines = wrap(`„${v.message}”`, fI, 14, colW).slice(0, 5);
    page.drawRectangle({ x: L, y: y - (lines.length - 1) * 20 - 6, width: 2.5, height: lines.length * 20 + 4, color: RED });
    lines.forEach((ln, i) => page.drawText(ln, { x: L + 14, y: y - i * 20, size: 14, font: fI, color: rgb(0.88, 0.88, 0.88) }));
    y -= (lines.length - 1) * 20;
  }

  // Kod jak bilet: białe pole z czerwonym paskiem
  const ty = 92;
  const tw = 300;
  page.drawRectangle({ x: L, y: ty, width: tw, height: 66, color: WHITE });
  page.drawRectangle({ x: L, y: ty, width: 6, height: 66, color: RED });
  spaced(page, "KOD VOUCHERA", { x: L + 22, y: ty + 45, size: 8.5, font: fS, color: rgb(0.45, 0.45, 0.45), spacing: 2.2 });
  spaced(page, v.code, { x: L + 22, y: ty + 15, size: 26, font: fB, color: rgb(0, 0, 0), spacing: 1.5 });

  // QR do rezerwacji z wpisanym kodem
  const qrUrl = `${appUrl()}/rezerwacja?voucher=${encodeURIComponent(v.code)}`;
  const qrPng = await QRCode.toBuffer(qrUrl, { margin: 1, width: 360, color: { dark: "#000000", light: "#ffffff" } });
  const qr = await doc.embedPng(qrPng);
  page.drawRectangle({ x: L + tw + 14, y: ty, width: 66, height: 66, color: WHITE });
  page.drawImage(qr, { x: L + tw + 17, y: ty + 3, width: 60, height: 60 });

  page.drawText(`Ważny do ${fmtDate(v.validUntil)}`, { x: L, y: ty - 22, size: 11, font: fS, color: WHITE });
  const how = "Zarezerwuj termin na 2realsimracing.com i wpisz kod w podsumowaniu (albo zeskanuj QR). Możesz też zadzwonić.";
  wrap(how, fR, 9.5, 400).forEach((ln, i) => page.drawText(ln, { x: L, y: ty - 40 - i * 13, size: 9.5, font: fR, color: GREY }));

  // Stopka po prawej
  const foot = [`${SITE.salon} · ${SITE.address ?? ""}`, `${SITE.phone ?? ""} · 2realsimracing.com`];
  const fw = Math.max(...foot.map((t, i) => (i ? fR : fS).widthOfTextAtSize(t, 9.5)));
  page.drawRectangle({ x: W - 52 - fw, y: 12, width: fw + 30, height: 44, color: rgb(0, 0, 0), opacity: 0.72 });
  foot.forEach((t, i) => {
    const size = 9.5;
    page.drawText(t, { x: W - 40 - fR.widthOfTextAtSize(t, size), y: 34 - i * 13 + 13, size, font: i ? fR : fS, color: i ? DIM : GREY });
  });

  return doc.save();
}
