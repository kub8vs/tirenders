import { redirect } from "next/navigation";
import SalonPlanner from "@/components/panel/SalonPlanner";
import { canSee, staffUser } from "@/lib/auth";
import { dayPlans, polishHolidays, rules } from "@/lib/closures";
import { salonClashes } from "@/lib/salonClash";
import { addDays, todayWarsaw } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Page() {
  const u = await staffUser("calendar");
  if (!u) redirect("/panel");
  const today = todayWarsaw();
  const first = `${today.slice(0, 7)}-01`;
  const plans = [...(await dayPlans(first, addDays(first, 13 * 31))).values()];
  const list = (await rules()).filter((r) => r.dateTo >= today).sort((a, b) => a.dateFrom.localeCompare(b.dateFrom));
  const clash = await salonClashes(list);
  const y = Number(today.slice(0, 4));
  const holidays = { [y]: polishHolidays(y), [y + 1]: polishHolidays(y + 1) };
  return (
    <>
      <h1>Zamknięcie salonu</h1>
      <p style={{ color: "var(--muted)", maxWidth: 680, marginBottom: 24 }}>
        Tu ustawiasz dni, kiedy salon jest zamknięty albo otwarty w innych godzinach. Strona od razu pokazuje klientom tylko wolne godziny, a jeśli ktoś ma już rezerwację w tym czasie, zobaczysz go na liście poniżej.
      </p>
      <SalonPlanner today={today} plans={plans} rules={list} clash={clash} canRefund={canSee(u, "refunds")} holidays={holidays} />
    </>
  );
}
