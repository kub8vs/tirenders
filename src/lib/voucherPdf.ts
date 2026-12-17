import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import type { Voucher } from "@prisma/client";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import { SITE, simById } from "@/config/site";

// Voucher do druku: A6 poziomo, dwie strony (wzór graficzny klienta).
const DIR = path.join(process.cwd(), "assets", "voucher");
const file = (n: string) => readFile(path.join(DIR, n));

const RED = rgb(0.86, 0.1, 0.12);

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

// Wzór od klienta (A6 poziomo, dwustronny, ze spadami): przód = grafika, tył = pola do wpisania, które wypełniamy.
const A6W = 436.535;
const A6H = 314.646;
const INK = rgb(0.07, 0.07, 0.08);
/** Pola na tyle vouchera, w punktach od lewego górnego rogu: x1, y1, x2, y2. */
const BOX = { who: [208.1, 108.6, 407.1, 146.6], what: [193.7, 175.4, 407.1, 214.0], code: [178.0, 242.8, 311.5, 280.1], date: [320.7, 242.8, 407.1, 280.1] } as const;

export async function voucherPdf(v: Voucher) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Voucher 2Real Simracing ${v.code}`);
  doc.setAuthor(SITE.salon);
  const [semi, bold, ital, front, back] = await Promise.all([
    file("Inter-SemiBold.ttf"),
    file("Inter-ExtraBoldItalic.ttf"),
    file("Inter-Italic.ttf"),
    file("a6-przod.jpg"),
    file("a6-tyl.jpg"),
  ]);
  const fS = await doc.embedFont(semi, { subset: true });
  const fB = await doc.embedFont(bold, { subset: true });
  const fI = await doc.embedFont(ital, { subset: true });
  const p1 = doc.addPage([A6W, A6H]);
  p1.drawImage(await doc.embedJpg(front), { x: 0, y: 0, width: A6W, height: A6H });
  const p2 = doc.addPage([A6W, A6H]);
  p2.drawImage(await doc.embedJpg(back), { x: 0, y: 0, width: A6W, height: A6H });

  // Tekst wyśrodkowany w polu (y w PDF liczony od dołu).
  const inBox = (b: readonly number[], t: string, font: PDFFont, size: number, dy = 0, color = INK) => {
    const [x1, y1, x2, y2] = b;
    const s = fit(t, font, size, x2 - x1 - 14, 6);
    const w = font.widthOfTextAtSize(t, s);
    p2.drawText(t, { x: (x1 + x2) / 2 - w / 2, y: A6H - (y1 + y2) / 2 - s * 0.35 + dy, size: s, font, color });
  };

  // Dla kogo (+ życzenia małą kursywą pod spodem)
  const wish = v.message ? wrap(`„${v.message}”`, fI, 6.2, BOX.who[2] - BOX.who[0] - 16).slice(0, 2) : [];
  inBox(BOX.who, v.recipient.toUpperCase(), fB, 15, wish.length ? 4 + wish.length * 3.5 : 0);
  wish.forEach((ln, i) => inBox(BOX.who, ln, fI, 6.2, -4 - i * 7.5 + (wish.length - 1) * 2, rgb(0.3, 0.3, 0.32)));

  // Kwota / symulator
  if (v.kind === "SIM") {
    const sim = simById(v.simulatorId ?? "");
    inBox(BOX.what, `${v.durationMin} MIN · ${(sim?.name ?? "SYMULATOR").toUpperCase()}`, fB, 14);
  } else {
    inBox(BOX.what, `${(v.value / 100).toFixed(0)} ZŁ`, fB, 20, 2, RED);
    inBox(BOX.what, "na dowolne stanowisko", fS, 6.5, -10, rgb(0.35, 0.35, 0.37));
  }
  inBox(BOX.code, v.code, fB, 14);
  inBox(BOX.date, new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Warsaw" }).format(v.validUntil), fB, 12);

  // Jak wykorzystać: pod polami, mały szary tekst
  const how = "Zarezerwuj na 2realsimracing.com i wpisz kod w podsumowaniu albo zadzwoń.";
  const hs = 6.2;
  p2.drawText(how, { x: (BOX.code[0] + BOX.date[2]) / 2 - fS.widthOfTextAtSize(how, hs) / 2, y: A6H - 292, size: hs, font: fS, color: rgb(0.4, 0.4, 0.42) });

  return doc.save();
}
