import { redirect } from "next/navigation";
import SalonClosure from "@/components/panel/SalonClosure";
import { staffUser } from "@/lib/auth";
import { closedDays } from "@/lib/closures";
import { addDays, todayWarsaw } from "@/lib/time";

export default async function Page() {
  if (!(await staffUser("calendar"))) redirect("/panel");
  const today = todayWarsaw();
  const closures = await closedDays(today, addDays(today, 365));
  return (
    <>
      <h1>Zamknięcie salonu</h1>
      <p style={{ color: "var(--muted)", maxWidth: 640, marginBottom: 24 }}>
        Wybierz dzień albo kilka dni, kiedy salon jest zamknięty (święta, urlop, remont). Klienci nie zarezerwują wtedy nic na stronie. Jeśli ktoś ma już rezerwację w te dni, od razu pokażemy listę z telefonami.
      </p>
      <SalonClosure page date={today} closedNote={null} upcoming={[...closures].map(([date, note]) => ({ date, note }))} />
    </>
  );
}
