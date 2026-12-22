import type { Booking, Voucher } from "@prisma/client";
import { BOOKING, SITE, simById } from "@/config/site";
import { pln } from "./pricing";
import { fmtLong, fmtDate, fmtTime } from "./time";
import { manageUrl, payUrl, siteUrl } from "./tokens";

export const appUrl = siteUrl;

type L = "pl" | "en";
const lang = (b: { locale: string }): L => (b.locale === "en" ? "en" : "pl");

// Wygląd maili: czarne tło jak na stronie, logo 2Real, czerwona linia startowa, białe CTA z czarną strzałką.
// Obrazki zawsze z 2realsimracing.com (folder /img jest poza licznikiem i bramką, więc działa też przed otwarciem).
const ASSET = "https://2realsimracing.com/img/mail";
const RED = "#ff2a2a";
const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
// Gmail na iPhonie w trybie ciemnym odwraca kolory (czarne tło robi się białe). Obejście:
// tło jako obrazek (obrazków nie odwraca) + tekst w dwóch warstwach mix-blend-mode, które cofają odwrócenie.
const BG0 = `${ASSET}/bg-0.png`;
const BG7 = `${ASSET}/bg-7.png`;
const bg = (url: string, color: string) => `background-color:${color};background-image:url('${url}');background-repeat:repeat`;
const keep = (html: string) => `<div class="gm-s"><div class="gm-d">${html}</div></div>`;

type ShellOpts = { hero?: boolean; kicker?: string; preheader?: string };

function shell(title: string, body: string, o: ShellOpts = {}) {
  const lights = Array.from({ length: 5 }, () => `<td style="padding:0 3px"><div style="width:10px;height:10px;border-radius:50%;background:${RED};box-shadow:0 0 8px ${RED}"></div></td>`).join("");
  const links = [
    ["Rezerwacja", `${appUrl()}/rezerwacja`],
    ["Cennik", `${appUrl()}/cennik`],
    ["Regulamin", `${appUrl()}/regulamin`],
  ].map(([t, h]) => `<a href="${h}" style="color:#8c8c8c;text-decoration:none">${t}</a>`).join(`<span style="color:#333"> &nbsp;·&nbsp; </span>`);
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${title}</title><style>u + .body .gm-s{background:#000;mix-blend-mode:screen}u + .body .gm-d{background:#000;mix-blend-mode:difference}</style></head>
<body class="body" style="margin:0;padding:0;background:#000;color:#f4f4f2;font-family:${FONT};-webkit-font-smoothing:antialiased">
${o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${o.preheader}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${bg(BG0, "#000")}" bgcolor="#000000" background="${BG0}"><tr><td align="center" style="padding:28px 12px 40px;${bg(BG0, "#000")}" background="${BG0}">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;${bg(BG7, "#070707")};border:1px solid #1a1a1a;border-radius:18px;overflow:hidden" bgcolor="#070707" background="${BG7}">
<tr><td style="height:3px;line-height:3px;font-size:0;background:${RED};background-image:linear-gradient(90deg,${RED},#ff8a00)">&nbsp;</td></tr>
<tr><td align="center" style="padding:34px 32px 26px;${bg(BG7, "#070707")}" background="${BG7}"><a href="${appUrl()}" style="text-decoration:none"><img src="${ASSET}/2real-logo.png" width="190" height="64" alt="2Real Simracing by Tirenders" style="display:block;border:0;width:190px;height:auto;color:#fff;font-size:20px;font-weight:700"></a></td></tr>
${o.hero ? `<tr><td style="padding:0"><img src="${ASSET}/hero.jpg" width="560" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ""}
<tr><td style="padding:${o.hero ? "34px" : "6px"} 36px 0;${bg(BG7, "#070707")}" background="${BG7}">${keep(`
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:18px"><tr>${lights}${o.kicker ? `<td style="padding-left:12px;font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#8c8c8c">${o.kicker}</td>` : ""}</tr></table>
<div style="font-size:32px;line-height:1.08;font-weight:800;font-style:italic;letter-spacing:-.01em;color:#fff;text-transform:uppercase;margin:0 0 18px">${title}</div>
<div style="font-size:15px;line-height:1.65;color:#bdbdbd">${body}</div>`)}
</td></tr>
<tr><td style="padding:36px 36px 0;${bg(BG7, "#070707")}" background="${BG7}"><div style="height:1px;background:#1d1d1d;line-height:1px;font-size:0">&nbsp;</div></td></tr>
<tr><td style="padding:22px 36px 30px;font-size:12px;line-height:1.7;color:#5a5a5a;${bg(BG7, "#070707")}" background="${BG7}">${keep(`
<b style="color:#bdbdbd">${SITE.salon}</b> · ${SITE.address && SITE.address.includes(SITE.city) ? SITE.address : [SITE.address, SITE.city].filter(Boolean).join(", ")}<br>
${SITE.phone ? `<a href="tel:${SITE.phone.replace(/\s/g, "")}" style="color:#8c8c8c;text-decoration:none">${SITE.phone}</a> · ` : ""}<a href="mailto:${SITE.email}" style="color:#8c8c8c;text-decoration:none">${SITE.email}</a><br>
<div style="padding-top:10px">${links}</div>`)}
</td></tr>
</table>
${keep(`<div style="padding-top:18px;font-size:11px;color:#3a3a3a;font-family:${FONT}">Prawdziwe auto. Prawdziwy ruch. Ty prowadzisz.</div>`)}
</td></tr></table></body></html>`;
}

function rows(b: Booking, l: L, withCode = true) {
  const sim = simById(b.simulatorId);
  const list: [string, string][] = [
    [l === "pl" ? "Kiedy" : "When", fmtLong(b.start, l)],
    [l === "pl" ? "Stanowisko" : "Rig", sim?.name ?? b.simulatorId],
    [l === "pl" ? "Czas" : "Duration", `${b.durationMin} min`],
    [l === "pl" ? "Zapłacono" : "Paid", pln(b.priceGross, l)],
    [l === "pl" ? "Kod" : "Code", `<span style="letter-spacing:.2em;color:${RED}">${b.code}</span>`],
  ].slice(0, withCode ? 5 : 4) as [string, string][];
  const r = ([k, v]: [string, string], i: number) => {
    const line = i < list.length - 1 ? "border-bottom:1px solid #1d1d1d;" : "";
    return `<tr><td style="padding:12px 16px;${line}color:#8c8c8c;font-size:13px">${k}</td><td style="padding:12px 16px;${line}color:#fff;text-align:right;font-size:14px;font-weight:600">${v}</td></tr>`;
  };
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background:#0d0d0d;border:1px solid #1d1d1d;border-radius:14px;border-collapse:separate">${list.map(r).join("")}</table>`;
}

/** Kod rezerwacji jak bilet: duży, kursywa, czerwona kreska z boku. */
const ticket = (code: string, label: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td align="center" style="background:#fff;border-radius:14px;border-left:6px solid ${RED};padding:16px 20px">
<div style="font-size:11px;letter-spacing:.26em;text-transform:uppercase;color:#777;padding-bottom:4px">${label}</div>
<div style="font-size:34px;line-height:1;font-weight:800;font-style:italic;letter-spacing:.16em;color:#000">${code}</div></td></tr></table>`;

const btn = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0"><tr><td style="background:#fff;border-radius:999px">
<a href="${href}" style="display:inline-block;padding:15px 12px 15px 26px;color:#000;text-decoration:none;font-size:15px;font-weight:600;font-family:${FONT}">${label}&nbsp;&nbsp;<span style="display:inline-block;width:30px;height:30px;line-height:30px;border-radius:50%;background:#000;color:#fff;text-align:center;font-size:15px;vertical-align:middle">&rarr;</span></a></td></tr></table>`;

export function confirmationEmail(b: Booking, payOnSite = false) {
  const l = lang(b);
  const pl = {
    subject: `Pole position zajęte · ${fmtDate(b.start, l, { day: "numeric", month: "long" })}, ${fmtTime(b.start)}`,
    title: "Pole position zajęte.",
    body: `Cześć ${b.name.split(" ")[0]}, Twoje stanowisko czeka.${rows(b, l, false)}
${ticket(b.code, l === "pl" ? "Twój kod na recepcji" : "Your code at the desk")}
<p style="margin:0 0 16px">Na recepcji podaj ten kod albo swoje imię i nazwisko. Prosimy o przybycie do salonu <b style="color:#fff">${BOOKING.arriveEarlyMin} minut przed godziną rezerwacji</b>: ustawimy fotel, pedały i powiemy, gdzie hamować.</p>
<p style="margin:0 0 22px">${payOnSite ? `Płatność na miejscu w salonie, przed jazdą: ${(b.priceGross / 100).toFixed(2).replace(".", ",")} zł. Jeśli nie możesz przyjść, zadzwoń do nas.` : `Odwołanie z pełnym zwrotem co najmniej ${BOOKING.freeCancelHours} h przed startem. Później możesz już tylko przełożyć termin (aż do startu).`} Regulamin w załączniku.${b.invoiceBuyer ? " Fakturę na firmę wyślemy osobnym mailem." : ""}</p>
${btn(manageUrl(b.code), "Zarządzaj rezerwacją")}`,
  };
  const en = {
    subject: `Pole position secured · ${fmtDate(b.start, l, { day: "numeric", month: "long" })}, ${fmtTime(b.start)}`,
    title: "Pole position secured.",
    body: `Hi ${b.name.split(" ")[0]}, your rig is waiting.${rows(b, l, false)}
${ticket(b.code, l === "pl" ? "Twój kod na recepcji" : "Your code at the desk")}
<p style="margin:0 0 16px">At the front desk give us this code or your full name. Please arrive at the venue <b style="color:#fff">${BOOKING.arriveEarlyMin} minutes before your booking time</b> so we can set your seat and pedals and tell you where to brake.</p>
<p style="margin:0 0 22px">Full refund if cancelled at least ${BOOKING.freeCancelHours} h before the start. After that you can only reschedule (until the start). Terms attached.${b.invoiceBuyer ? " Your company invoice follows in a separate e-mail." : ""}</p>
${btn(manageUrl(b.code), "Manage booking")}`,
  };
  const t = l === "pl" ? pl : en;
  return { subject: t.subject, html: shell(t.title, t.body, { hero: true, kicker: l === "pl" ? "Rezerwacja potwierdzona" : "Booking confirmed", preheader: `${fmtLong(b.start, l)} · ${simById(b.simulatorId)?.name ?? ""}` }), text: `${t.title} ${fmtLong(b.start, l)} · ${simById(b.simulatorId)?.name} · ${b.durationMin} min · ${b.code}` };
}

export function reminder24(b: Booking) {
  const l = lang(b);
  const sim = simById(b.simulatorId)?.name;
  const t = fmtTime(b.start);
  const email =
    l === "pl"
      ? { subject: `Jutro o ${t} jedziesz`, title: "Jutro jedziesz.", body: `Przypominamy o sesji.${rows(b, l)}<p>Weź wygodne buty z cienką podeszwą. W kaskach i rękawiczkach nie musisz przychodzić, wszystko mamy na miejscu.</p>${btn(manageUrl(b.code), "Zarządzaj rezerwacją")}` }
      : { subject: `Tomorrow at ${t} you drive`, title: "You drive tomorrow.", body: `A quick reminder about your session.${rows(b, l)}<p>Wear comfy shoes with thin soles. Everything else is on us.</p>${btn(manageUrl(b.code), "Manage booking")}` };
  const sms =
    l === "pl"
      ? `TIRENDERS: Jutro o ${t} masz ${sim} (${b.durationMin} min). Kod: ${b.code}. Do zobaczenia!`
      : `TIRENDERS: Tomorrow at ${t} you're on ${sim} (${b.durationMin} min). Code: ${b.code}. See you!`;
  return { email: { subject: email.subject, html: shell(email.title, email.body, { hero: true, kicker: l === "pl" ? "Przypomnienie" : "Reminder" }) }, sms };
}

// Jedyny SMS do klienta: 2 h przed startem. Bez polskich znaków, żeby zmieścić się w 1 SMS-ie (160 znaków).
export function reminderSms(b: Booking) {
  const sim = simById(b.simulatorId)?.name;
  return lang(b) === "pl"
    ? `Widzimy sie za 2 godziny w ${sim}! Start ${fmtTime(b.start)}, ul. Postepu 11 (wjazd od Marynarskiej). Kod: ${b.code}. Badz ${BOOKING.arriveEarlyMin} min wczesniej. 2Real Simracing`
    : `See you in 2 hours in the ${sim}! Start ${fmtTime(b.start)}, Postepu 11 (enter from Marynarska). Code: ${b.code}. Come ${BOOKING.arriveEarlyMin} min early. 2Real Simracing`;
}

export function reviewEmail(b: Booking) {
  const l = lang(b);
  const url = process.env.GOOGLE_REVIEW_URL || SITE.instagram.salon;
  return l === "pl"
    ? { subject: "Jak było na torze?", html: shell("Jak było na torze?", `Dzięki za wizytę. Jeśli było grubo, zostaw nam opinię w Google: to dla nas paliwo.<div style="margin:24px 0">${btn(url, "Wystaw opinię")}</div>Następna sesja? <a href="${appUrl()}/rezerwacja" style="color:#fff">Zarezerwuj kolejny stint</a>.`, { hero: true, kicker: "Po jeździe" }) }
    : { subject: "How was the track?", html: shell("How was the track?", `Thanks for coming by. If it was a blast, leave us a Google review: it's fuel for us.<div style="margin:24px 0">${btn(url, "Leave a review")}</div>Next session? <a href="${appUrl()}/rezerwacja" style="color:#fff">Book another stint</a>.`, { hero: true, kicker: "After the race" }) };
}

export function cancelledEmail(b: Booking, refund: number, reason: "customer" | "conflict" | "admin" | "closure", closureNote = "") {
  const l = lang(b);
  const money =
    refund > 0
      ? l === "pl" ? `Zwrot ${pln(refund, l)} wróci na Twoje konto w ciągu kilku dni roboczych.` : `A refund of ${pln(refund, l)} will reach your account within a few business days.`
      : reason === "closure" ? "" : l === "pl" ? "Ta rezerwacja nie kwalifikuje się do zwrotu." : "This booking is not eligible for a refund.";
  const tel = SITE.phone ? (l === "pl" ? ` Zadzwoń do nas (${SITE.phone}), a pomożemy wybrać inny termin.` : ` Call us (${SITE.phone}) and we'll help you pick another slot.`) : "";
  if (reason === "closure") {
    const why = l === "pl"
      ? `Bardzo przepraszamy, ale w tym czasie salon będzie zamknięty${closureNote ? ` (${closureNote})` : ""}, więc musimy odwołać Twoją rezerwację.${tel}`
      : `We're very sorry, but the venue will be closed at that time${closureNote ? ` (${closureNote})` : ""}, so we have to cancel your booking.${tel}`;
    return l === "pl"
      ? { subject: `Przepraszamy, rezerwacja ${b.code} odwołana`, html: shell("Przepraszamy.", `<p>${why}</p>${rows(b, l)}${money ? `<p>${money}</p>` : ""}${btn(`${appUrl()}/rezerwacja`, "Wybierz nowy termin")}`, { kicker: "Odwołanie" }) }
      : { subject: `Sorry, booking ${b.code} cancelled`, html: shell("We're sorry.", `<p>${why}</p>${rows(b, l)}${money ? `<p>${money}</p>` : ""}${btn(`${appUrl()}/rezerwacja`, "Pick a new slot")}`, { kicker: "Cancellation" }) };
  }
  const why =
    reason === "conflict"
      ? l === "pl" ? "Płatność dotarła po czasie, a ktoś zdążył zająć ten termin. Przepraszamy, zwracamy całą kwotę." : "Your payment arrived after the hold expired and someone took the slot. Sorry, we're refunding the full amount."
      : l === "pl" ? "Rezerwacja została odwołana." : "Your booking has been cancelled.";
  return l === "pl"
    ? { subject: `Rezerwacja ${b.code} odwołana`, html: shell("Rezerwacja odwołana.", `${why}${rows(b, l)}<p>${money}</p>${btn(`${appUrl()}/rezerwacja`, "Wybierz nowy termin")}`, { kicker: "Odwołanie" }) }
    : { subject: `Booking ${b.code} cancelled`, html: shell("Booking cancelled.", `${why}${rows(b, l)}<p>${money}</p>${btn(`${appUrl()}/rezerwacja`, "Pick a new slot")}`, { kicker: "Cancellation" }) };
}

export function rescheduledEmail(b: Booking) {
  const l = lang(b);
  return l === "pl"
    ? { subject: `Nowy termin: ${fmtLong(b.start, l)}`, html: shell("Termin zmieniony.", `Zapisaliśmy nowy termin.${rows(b, l)}${btn(manageUrl(b.code), "Zarządzaj rezerwacją")}`, { kicker: "Zmiana terminu" }) }
    : { subject: `New time: ${fmtLong(b.start, l)}`, html: shell("Rescheduled.", `Your new slot is saved.${rows(b, l)}${btn(manageUrl(b.code), "Manage booking")}`, { kicker: "New time" }) };
}

/** Rezerwacja przez telefon: link do zapłaty (całość grupy w jednej płatności). */
export function payLinkEmail(list: Booking[]) {
  const b = list[0];
  const total = list.reduce((a, x) => a + x.priceGross, 0);
  const sims = list.map((x) => simById(x.simulatorId)?.name ?? x.simulatorId).join(", ");
  const until = b.holdExpiresAt ? fmtLong(b.holdExpiresAt, "pl") : "";
  return {
    subject: `Zapłać za rezerwację ${b.code} · ${fmtLong(b.start, "pl")}`,
    html: shell(
      "Termin czeka na Ciebie.",
      `Cześć ${b.name.split(" ")[0]}, zarezerwowaliśmy dla Ciebie: <b style="color:#fff">${sims}</b>, ${fmtLong(b.start, "pl")}, ${b.durationMin} min.
<p>Do zapłaty: <b style="color:#fff">${pln(total, "pl")}</b>${list.reduce((a, x) => a + x.discountAmount, 0) > 0 ? ` (po rabacie ${pln(list.reduce((a, x) => a + x.discountAmount, 0), "pl")})` : ""} (BLIK, karta, Apple Pay, Google Pay). Termin trzymamy do <b style="color:#fff">${until}</b>, potem wraca do sprzedaży.</p>
<div style="margin:24px 0">${btn(payUrl(b.code), "Zapłać i potwierdź")}</div>`,
    ),
    text: `Zapłać ${pln(total, "pl")} za rezerwację ${b.code}: ${payUrl(b.code)}`,
  };
}

export function payLinkSms(list: Booking[]) {
  const b = list[0];
  const total = list.reduce((a, x) => a + x.priceGross, 0);
  const when = `${fmtDate(b.start, "pl", { day: "2-digit", month: "2-digit" })} ${fmtTime(b.start)}`;
  const until = b.holdExpiresAt ? `${fmtDate(b.holdExpiresAt, "pl", { day: "2-digit", month: "2-digit" })} ${fmtTime(b.holdExpiresAt)}` : "";
  return `TIRENDERS: Rezerwacja ${when} czeka na platnosc ${(total / 100).toFixed(0)} zl do ${until}. Zaplac: ${payUrl(b.code)}`;
}

export function staffEmail(b: Booking) {
  return {
    subject: `Nowa rezerwacja ${b.code} · ${fmtLong(b.start, "pl")}`,
    html: shell("Nowa rezerwacja", `${rows(b, "pl")}<p>Klient: ${b.name} · ${b.email} · ${b.phone}</p><p><a style="color:#fff" href="${appUrl()}/panel">Otwórz panel</a></p>`, { kicker: "Panel" }),
  };
}

export function magicEmail(url: string, l: L) {
  return l === "pl"
    ? { subject: "Twój link do logowania", html: shell("Wsiadaj.", `Kliknij, żeby się zalogować. Link działa 20 minut i tylko raz.<div style="margin:24px 0">${btn(url, "Zaloguj się")}</div>Jeśli to nie Ty, zignoruj tę wiadomość.`, { kicker: "Logowanie" }) }
    : { subject: "Your sign-in link", html: shell("Jump in.", `Click to sign in. The link works for 20 minutes, once.<div style="margin:24px 0">${btn(url, "Sign in")}</div>If this wasn't you, ignore this email.`, { kicker: "Sign in" }) };
}

export function resetEmail(url: string, l: L) {
  return l === "pl"
    ? { subject: "Zmiana hasła", html: shell("Nowe hasło.", `Ktoś (mamy nadzieję, że Ty) poprosił o zmianę hasła. Kliknij, żeby ustawić nowe. Link działa godzinę i tylko raz.<div style="margin:24px 0">${btn(url, "Ustaw nowe hasło")}</div>Jeśli to nie Ty, zignoruj tę wiadomość: obecne hasło dalej działa.`, { kicker: "Konto" }) }
    : { subject: "Reset your password", html: shell("New password.", `Someone (hopefully you) asked to reset your password. Click to set a new one. The link works for an hour, once.<div style="margin:24px 0">${btn(url, "Set a new password")}</div>If this wasn't you, ignore this email: your current password still works.`, { kicker: "Account" }) };
}

export function passwordEmail(url: string, invite: boolean) {
  return invite
    ? { subject: "Dostęp do panelu 2Real Simracing", html: shell("Witaj w zespole.", `Masz dostęp do panelu salonu. Kliknij, żeby ustawić swoje hasło. Link działa 24 godziny i tylko raz.<div style="margin:24px 0">${btn(url, "Ustaw hasło")}</div>Potem logujesz się na ${appUrl()}/panel swoim e-mailem i hasłem.`, { kicker: "Panel salonu" }) }
    : { subject: "Ustaw hasło do panelu", html: shell("Nowe hasło.", `Kliknij, żeby ustawić hasło do panelu. Link działa 24 godziny i tylko raz.<div style="margin:24px 0">${btn(url, "Ustaw hasło")}</div>Jeśli to nie Ty, zignoruj tę wiadomość: obecne hasło dalej działa.`, { kicker: "Panel salonu" }) };
}

export function reportEmail(title: string, summary: string) {
  return shell(title, summary);
}

const vTitle = (v: Voucher) => (v.kind === "SIM" ? `${simById(v.simulatorId ?? "")?.name ?? "Symulator"} · ${v.durationMin} min jazdy` : `${(v.value / 100).toFixed(0)} zł do wykorzystania`);
const vDate = (d: Date) => new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" }).format(d);

/** Mail do kupującego voucher, z PDF w załączniku. */
export function voucherEmail(v: Voucher) {
  const list: [string, string][] = [
    ["Dla kogo", v.recipient],
    ["Voucher", vTitle(v)],
    ["Ważny do", vDate(v.validUntil)],
    ["Zapłacono", pln(v.price, "pl")],
  ];
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background:#0d0d0d;border:1px solid #1d1d1d;border-radius:14px;border-collapse:separate">${list
    .map(([k, val], i) => `<tr><td style="padding:12px 16px;${i < list.length - 1 ? "border-bottom:1px solid #1d1d1d;" : ""}color:#8c8c8c;font-size:13px">${k}</td><td style="padding:12px 16px;${i < list.length - 1 ? "border-bottom:1px solid #1d1d1d;" : ""}color:#fff;text-align:right;font-size:14px;font-weight:600">${val}</td></tr>`)
    .join("")}</table>`;
  const pickup =
    v.source === "SALON"
      ? `<p style="margin:0 0 16px">Voucher jest w załączniku (PDF, A6, przód i tył). Wydrukuj go albo prześlij dalej.</p>`
      : `<p style="margin:0 0 16px">Voucher jest w załączniku (PDF, A6, przód i tył). Wydrukuj go albo po prostu prześlij dalej.</p>`;
  const body = `Dziękujemy ${v.buyerName.split(" ")[0]}! Voucher jest aktywny.${table}
${ticket(v.code, "Kod vouchera")}
${pickup}
<p style="margin:0 0 22px">Jak wykorzystać: zarezerwuj termin na stronie i wpisz kod w podsumowaniu rezerwacji${v.kind === "AMOUNT" ? ". Jeśli zostanie część kwoty, zostaje na kodzie na kolejną jazdę" : ""}. Można też zadzwonić do salonu.</p>
${btn(`${appUrl()}/rezerwacja?voucher=${encodeURIComponent(v.code)}`, "Zarezerwuj z voucherem")}`;
  return {
    subject: `Voucher 2Real dla ${v.recipient} · ${v.code}`,
    html: shell("Prezent gotowy.", body, { hero: true, kicker: "Voucher podarunkowy", preheader: `${vTitle(v)} · ważny do ${vDate(v.validUntil)}` }),
    text: `Voucher 2Real dla ${v.recipient}: ${vTitle(v)}. Kod ${v.code}, ważny do ${vDate(v.validUntil)}.`,
  };
}
