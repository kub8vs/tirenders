import { NextResponse, type NextRequest } from "next/server";

// Domeny:
// - 2realsimracing.com (+ www): główna domena. Gdy COMING_SOON=1, pokazuje tylko licznik do otwarcia.
// - *.vercel.app (tirenders-symulatory.vercel.app): cała strona z panelem, prywatna. Wejście tylko
//   przez link ?dostep=DOSTEP_KEY, który zapisuje ciasteczko na 90 dni. Bez niego: „nie znaleziono”.
// - tirenders.pl: wycofana, zawsze „nie znaleziono”.
const MAIN = (h: string) => h === "2realsimracing.com" || h.endsWith(".2realsimracing.com");
const DEAD = (h: string) => h === "tirenders.pl" || h.endsWith(".tirenders.pl");
const PRIVATE = (h: string) => h.endsWith(".vercel.app");
const COOKIE = "dostep";
// /panel + jego API: linki z zaproszeń do ustawienia hasła i sam panel działają też przy liczniku (logowanie i tak wymagane).
const OPEN_PATHS = ["/panel", "/api/panel", "/api/admin", "/api/auth", "/konto/haslo", "/zaplac", "/rezerwacja/zarzadzaj", "/rezerwacja/sukces", "/rezerwacja/anulowano", "/api/bookings", "/api/availability", "/api/tpay", "/api/quote"];
const hidden = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };

function notFound(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "not_found" }, { status: 404, headers: hidden });
  return new NextResponse(NOT_FOUND, { status: 404, headers: { ...hidden, "Content-Type": "text/html; charset=utf-8" } });
}

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || req.nextUrl.hostname).split(":")[0].toLowerCase();
  if (DEAD(host)) return notFound(req);

  if (PRIVATE(host)) {
    const key = process.env.DOSTEP_KEY;
    if (!key) return notFound(req);
    const url = req.nextUrl;
    if (url.searchParams.get(COOKIE) === key) {
      url.searchParams.delete(COOKIE);
      const res = NextResponse.redirect(url);
      res.cookies.set(COOKIE, key, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 90, path: "/" });
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }
    if (req.cookies.get(COOKIE)?.value !== key) return notFound(req);
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  if (MAIN(host) && process.env.COMING_SOON === "1") {
    const p = req.nextUrl.pathname;
    // Linki z maili i SMS-ów (płatność za rezerwację telefoniczną, zarządzanie rezerwacją) działają też przy liczniku.
    if (OPEN_PATHS.some((x) => p === x || p.startsWith(x + "/"))) return NextResponse.next();
    if (p.startsWith("/api/")) return NextResponse.json({ error: "wkrotce" }, { status: 403, headers: hidden });
    return new NextResponse(PAGE, { status: 200, headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" } });
  }
  return NextResponse.next();
}

const NOT_FOUND = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>404</title><style>html,body{height:100%;margin:0;background:#000;color:#777;font:15px/1.4 Helvetica,Arial,sans-serif;display:grid;place-items:center}</style></head><body>404 · Nie znaleziono</body></html>`;

export const config = {
  // Pliki strony, zadania automatyczne, powiadomienia Tpay i health działają zawsze.
  matcher: ["/((?!_next/|_vercel/|img/|video/|dokumenty/|icon\\.svg|icon\\.png|apple-touch-icon\\.png|favicon\\.ico|api/cron/|api/tpay/notify|api/health).*)"],
};

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000"><title>2Real Simracing · Symulatory jazdy w Warszawie</title><meta name="description" content="Symulatory wyścigowe w prawdziwych karoseriach aut. Warszawa, ul. Postępu 11. Otwarcie w piątek 11 grudnia."><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/icon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
*{box-sizing:border-box;margin:0}html,body{height:100%;background:#000;color:#f4f4f2;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif}
body{background:radial-gradient(ellipse 80% 55% at 50% 100%,rgba(255,42,42,.16),transparent 70%),#000}
main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(28px,6vh,56px);padding:40px 16px;text-align:center}
.logo{width:min(340px,72vw);height:auto}
.lights{display:flex;gap:10px}.lights i{width:12px;height:12px;border-radius:50%;background:#2a0a0a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:background .25s,box-shadow .25s}
.lights i.on{background:#ff2a2a;box-shadow:0 0 14px #ff2a2a}
.count{display:flex;gap:clamp(10px,3vw,28px);font-variant-numeric:tabular-nums}
.u{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:clamp(58px,17vw,120px)}
.u b{font-size:clamp(40px,12vw,96px);font-weight:800;line-height:1;letter-spacing:-.02em}
.u small{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#8c8c8c}
.sep{font-size:clamp(40px,12vw,96px);font-weight:300;line-height:1;color:#3a3a3a}
.when{font-size:13px;letter-spacing:.24em;text-transform:uppercase;color:#8c8c8c;line-height:1.9}
.when span{color:#ff2a2a}
.addr{display:flex;flex-direction:column;gap:6px;align-items:center;color:#f4f4f2;text-decoration:none;padding:16px 26px;border:1px solid rgba(255,255,255,.14);border-radius:999px;transition:border-color .25s,background .25s}
.addr:hover{border-color:rgba(255,255,255,.3);background:rgba(255,255,255,.04)}
.addr b{font-size:clamp(18px,4.6vw,24px);font-weight:700;letter-spacing:.01em}.addr small{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#8c8c8c}
.ig{display:flex;gap:18px;justify-content:center;flex-wrap:wrap}.ig a{color:#8c8c8c;text-decoration:none;font-size:13px;letter-spacing:.14em;border-bottom:1px solid #333;padding-bottom:2px}.ig a:hover{color:#fff;border-color:#fff}
</style></head><body><main>
<img class="logo" src="/img/2real-logo.webp" alt="2Real Simracing by Tirenders" width="1109" height="384">
<div class="lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
<div class="count" role="timer" aria-label="Odliczanie do otwarcia">
<div class="u"><b id="d">--</b><small>dni</small></div><div class="sep">:</div>
<div class="u"><b id="h">--</b><small>godz</small></div><div class="sep">:</div>
<div class="u"><b id="m">--</b><small>min</small></div><div class="sep">:</div>
<div class="u"><b id="s">--</b><small>sek</small></div>
</div>
<p class="when">Otwarcie <span>piątek 11.12.2026 · 14:00</span></p>
<a class="addr" href="https://maps.google.com/?q=ul.+Post%C4%99pu+11,+02-676+Warszawa" target="_blank" rel="noopener"><b>ul. Postępu 11</b><small>02-676 Warszawa · Mokotów</small></a>
<nav class="ig"><a href="https://www.instagram.com/2realsimracing/" target="_blank" rel="noopener">@2realsimracing</a><a href="https://www.instagram.com/tirenders_/" target="_blank" rel="noopener">@tirenders_</a></nav>
</main>
<script>
var T=Date.parse("2026-12-11T14:00:00+01:00"),L=document.querySelectorAll(".lights i");
function p(n){return n<10?"0"+n:""+n}
function t(){var r=Math.max(0,T-Date.now()),x=Math.floor(r/1e3);
document.getElementById("d").textContent=p(Math.floor(x/86400));document.getElementById("h").textContent=p(Math.floor(x%86400/3600));
document.getElementById("m").textContent=p(Math.floor(x%3600/60));document.getElementById("s").textContent=p(x%60);
var k=x%6;for(var i=0;i<L.length;i++)L[i].className=i<k?"on":""}
t();setInterval(t,1000);
</script></body></html>`;
