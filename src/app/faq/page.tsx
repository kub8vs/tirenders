import FaqRadio from "@/components/faq/FaqRadio";
import Split from "@/components/Split";
import { BOOKING } from "@/config/site";
import { getLang, tr } from "@/lib/i18n";

export const metadata = { title: "FAQ" };

const QA = [
  { cat: "start", pl: ["Muszę umieć jeździć?", "Nie. Prawo jazdy nie jest potrzebne. Przed startem pokażemy Ci, jak działa kierownica i pedały, i dobierzemy poziom trudności."], en: ["Do I need to know how to drive?", "No. You don't need a licence. Before you start we'll show you the wheel and pedals and set the difficulty."] },
  { cat: "group", pl: ["Ile osób może jechać naraz?", "Mamy 7 stanowisk (jedno w budowie). Każde rezerwujesz osobno, więc w grupie robicie kilka rezerwacji na tę samą godzinę i ścigacie się razem."], en: ["How many people can drive at once?", "We have 7 rigs (one still being built). Each is booked separately, so a group makes several bookings for the same time and races together."] },
  { cat: "start", pl: ["Ile wcześniej mam przyjść?", `${BOOKING.arriveEarlyMin} minut przed godziną rezerwacji. Ustawimy fotel, pedały i lusterka, a Twoje minuty zaczną lecieć dopiero na torze.`], en: ["How early should I arrive?", `${BOOKING.arriveEarlyMin} minutes before your booking. We'll set your seat, pedals and mirrors, and your minutes only start on track.`] },
  { cat: "book", pl: ["Jak mogę odwołać rezerwację?", `W swoim koncie. Co najmniej ${BOOKING.freeCancelHours} h przed startem odwołasz bez kosztów i dostaniesz pełny zwrot w ciągu 14 dni. Później nie odwołasz, ale możesz bez dopłaty przełożyć termin, aż do samego startu, ile razy chcesz (jazda musi się odbyć w ciągu 12 miesięcy).`], en: ["How do I cancel?", `In your account. At least ${BOOKING.freeCancelHours} h before the start it's free with a full refund within 14 days. After that you can't cancel, but you can reschedule at no cost until the start, as many times as you like (within 12 months).`] },
  { cat: "start", pl: ["Od ilu lat można jeździć?", "Od 13 lat, przy wzroście co najmniej 140 cm. Młodsze dziecko pojedzie za zgodą rodzica lub opiekuna, który robi za nie rezerwację. Możemy poprosić o dokument potwierdzający wiek."], en: ["How old do I need to be?", "13+, with a minimum height of 140 cm. Younger kids can drive with a parent's or guardian's consent; the parent makes the booking. We may ask for ID to confirm age."] },
  { cat: "start", pl: ["Co jeśli się spóźnię?", "Czekamy do 10 minut, ale jazda kończy się o zarezerwowanej godzinie, więc jest krótsza. Przy większym spóźnieniu możemy nie zacząć, jeśli zabraknie czasu na bezpieczną jazdę."], en: ["What if I'm late?", "We wait up to 10 minutes, but the session still ends at the booked time, so it's shorter. If you're later than that we may not be able to start."] },
  { cat: "book", pl: ["Czy macie vouchery?", "Tak, fizyczne vouchery kwotowe kupisz na miejscu w salonie. Są ważne rok od zakupu. Przed jazdą zarezerwuj termin, a kod sprawdzimy w salonie."], en: ["Do you sell vouchers?", "Yes, physical gift vouchers are sold at the venue. They're valid for a year. Book a slot first and we'll check the code at the venue."] },
  { cat: "book", pl: ["Jak daleko do przodu mogę rezerwować?", `Do ${BOOKING.maxDaysAhead} dni do przodu, najpóźniej godzinę przed startem.`], en: ["How far ahead can I book?", `Up to ${BOOKING.maxDaysAhead} days ahead, at the latest one hour before the start.`] },
  { cat: "book", pl: ["Czym zapłacę?", "BLIK-iem, kartą, Apple Pay albo Google Pay. Płatność jest online przy rezerwacji."], en: ["How can I pay?", "BLIK, card, Apple Pay or Google Pay. You pay online when booking."] },
  { cat: "start", pl: ["Czy platformy ruchu to dla mnie?", "Jeśli źle znosisz karuzele, zacznij od stanowiska bez ruchu (BMW M4 albo Formuła 1). Platformę 5DOF lub 6DOF zawsze możesz dorzucić następnym razem."], en: ["Are the motion rigs for me?", "If you get motion sick on rides, start with a static rig (BMW M4 or Formula 1). You can always try 5DOF or 6DOF next time."] },
  { cat: "group", pl: ["Chcę cały salon na urodziny albo event firmowy.", "Super. Wyłączność całego salonu i sesje dłuższe niż 120 minut ustalamy telefonicznie."], en: ["I want the whole venue for a birthday or company event.", "Great. Full-venue hire and sessions over 120 minutes are arranged by phone."] },
  { cat: "shop", pl: ["Czy mogę kupić kierownicę?", "Tak. Kierownice przerabiane z prawdziwych kierownic samochodowych kupisz na miejscu. Wcześniej możesz je przetestować na naszych stanowiskach."], en: ["Can I buy a wheel?", "Yes. Wheels converted from real car steering wheels are sold in the venue. You can test them on our rigs first."] },
];

export default function Page() {
  const l = getLang();
  return (
    <>
      <div className="wrap page-hero">
        <p className="eyebrow" data-reveal>FAQ · {tr(l, { pl: "radio z boksu", en: "pit radio" })}</p>
        <Split as="h1" text={tr(l, { pl: "Pytania z padoku.", en: "Questions from the paddock." })} />
        <p data-reveal>{tr(l, { pl: "Kliknij pytanie, a boks odpowie przez radio.", en: "Tap a question and the pit wall answers over the radio." })}</p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <FaqRadio lang={l} items={QA.map((q) => ({ cat: q.cat, q: q[l][0], a: q[l][1] }))} />
        </div>
      </section>
    </>
  );
}
