import { unstable_cache } from "next/cache";
import { prisma } from "./db";

export const GOOGLE_VERIFY = "google-site-verification";

/** Kod weryfikacji Google z panelu (cache 10 min, czyszczony przy zapisie). */
export const googleVerification = unstable_cache(
  async () => (await prisma.siteSetting.findUnique({ where: { key: GOOGLE_VERIFY } }).catch(() => null))?.value ?? null,
  ["google-verification"],
  { revalidate: 600, tags: ["settings"] },
);

/** Z wklejonego tekstu (cały tag meta albo sam kod) wyciąga sam kod. */
export function parseGoogleCode(raw: string) {
  const s = raw.trim();
  const m = s.match(/content=["']([^"']+)["']/) ?? s.match(/google-site-verification[=:]\s*([A-Za-z0-9_-]+)/);
  const code = (m ? m[1] : s).trim();
  return /^[A-Za-z0-9_-]{20,120}$/.test(code) ? code : null;
}
