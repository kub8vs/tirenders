import ResetPassword from "@/components/account/ResetPassword";
import { prisma } from "@/lib/db";
import { getLang } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nowe hasło", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: { token?: string } }) {
  const t = searchParams.token ? await prisma.magicToken.findUnique({ where: { token: searchParams.token } }) : null;
  const valid = !!t && t.purpose === "reset" && !t.usedAt && t.expiresAt > new Date();
  return (
    <div className="wrap page-hero" style={{ maxWidth: 560, minHeight: "90vh" }}>
      <ResetPassword lang={getLang()} token={valid ? t!.token : null} email={valid ? t!.email : null} />
    </div>
  );
}
