// Wszystkie teksty strony w PL i EN. Ton: na „Ty”, luźno, z pazurem.

const pl = {
  meta: {
    title: "2Real Simracing · Symulatory jazdy w Warszawie",
    description: "Pierwszy w Polsce salon sim racingu w prawdziwych karoseriach aut. 7 stanowisk, platformy ruchu 5DOF i 6DOF. Warszawa, od 11.12.",
  },
  nav: { home: "Strona główna", offer: "Nasze symulatory", directions: "Jak dojechać", pricing: "Cennik", booking: "Rezerwacja", shop: "Sklep", gallery: "Galeria", about: "O nas", faq: "FAQ" },
  pill: { status: "Otwarcie 11.12", city: "Warszawa" },
  account: { signIn: "Zaloguj się", account: "Twoje konto" },
  hero: {
    srTitle: "Tirenders × 2Real Simracing – sim racing w prawdziwych karoseriach, Warszawa",
    specs: [
      ["S1", "7", "stanowisk", "Swoje wybierasz na planie salonu"],
      ["S2", "6DOF", "ruch", "2× 5DOF i 1× 6DOF. Czujesz każdy krawężnik"],
      ["S3", "3", "karoserie", "Prawdziwe BMW M4 F82, BMW E46 i Nissan 370Z"],
    ],
    tagline: "Ty nie grasz. *Ty prowadzisz.*",
    taglineMeta: ["Warszawa", "Otwarcie 11.12", "7 stanowisk"],
    cta: "Zarezerwuj jazdę",
    ctaSub: "od 49 zł · 15 min",
    cta2: "Zobacz stanowiska",
    skip: "Pomiń intro",
    gear: "Bieg",
    scroll: "Przewiń",
  },
  home: {
    manifesto: "Ty nie grasz. Ty prowadzisz.",
    manifestoBody:
      "Siadasz w *prawdziwym samochodzie*, z działającą kierownicą, prawdziwym fotelem, licznikiem oraz systemem iDrive. *Jedyne takie symulatory dostępne w całej Europie.*",
    stats: [
      ["7", "stanowisk w salonie"],
      ["3", "platformy ruchu: 2× 5DOF, 1× 6DOF"],
      ["3", "pełne karoserie: BMW M4 F82, BMW E46 i Nissan 370Z"],
    ],
    rigsEyebrow: "Stanowiska",
    rigsTitle: "Wybierz, *czym jedziesz.*",
    rigsLead: "Każde stanowisko rezerwujesz osobno. *Ty wybierasz miejsce* na planie salonu.",
    from: "od",
    soon: "Wkrótce",
    reelEyebrow: "W akcji",
    reelTitle: "Z toru *prosto do salonu.*",
    howEyebrow: "Jak to działa",
    howTitle: "Od kliknięcia do startu: *2 minuty.*",
    steps: [
      ["Wybierz czas", "Od 15 do 120 minut. Dłużej? Zadzwoń."],
      ["Wskaż stanowisko", "Na planie salonu widzisz, co jest wolne."],
      ["Zapłać BLIK-iem", "Albo szybkim przelewem. Slot trzymamy 10 minut."],
      ["Wjedź na tor", "Kod rezerwacji dostajesz mailem. 2 godziny przed startem przypomnimy SMS-em."],
    ],
    pricingEyebrow: "Cennik",
    pricingTitle: "Płacisz za *minuty na torze.*",
    pricingCta: "Pełny cennik",
    galleryEyebrow: "Z garażu",
    galleryTitle: "Tak to wygląda *od środka.*",
    shopEyebrow: "Sklep na miejscu",
    shopTitle: "Kierownice i *merch Himery.*",
    shopLead: "Kierownice z *prawdziwych aut*. Najpierw testujesz u nas, potem kupujesz. Na otwarciu także *merch Himery.*",
    shopCta: "Zobacz sklep",
    finalTitle: "Pierwszy taki *pit lane* w Polsce.",
    finalLead: "Warszawa, od 11.12. *Umów swoją jazdę*, zanim zrobią to inni.",
  },
  footer: {
    rights: "Wszystkie prawa zastrzeżone.",
    legal: { terms: "Regulamin", privacy: "Polityka prywatności", cookies: "Cookies" },
    contact: "Kontakt",
    addressSoon: "Adres ogłosimy przed otwarciem",
    phoneSoon: "Numer telefonu wkrótce",
    longer: "Sesje powyżej 120 min i wyłączność całego salonu ustalasz telefonicznie.",
    madeFor: "Tirenders × 2Real Simracing",
  },
};

type Dict = typeof pl;

const en: Dict = {
  meta: {
    title: "2Real Simracing · Racing simulators in Warsaw",
    description: "Poland's first sim racing venue built inside real car bodies. 7 rigs, 5DOF and 6DOF motion platforms. Warsaw, from 11 Dec.",
  },
  nav: { home: "Home", offer: "Our simulators", directions: "Getting here", pricing: "Pricing", booking: "Book", shop: "Shop", gallery: "Gallery", about: "About", faq: "FAQ" },
  pill: { status: "Opening 11 Dec", city: "Warsaw" },
  account: { signIn: "Sign in", account: "Your account" },
  hero: {
    srTitle: "Tirenders × 2Real Simracing – sim racing inside real car bodies, Warsaw",
    specs: [
      ["S1", "7", "rigs", "Pick yours on the venue map"],
      ["S2", "6DOF", "motion", "2× 5DOF and 1× 6DOF. Feel every kerb"],
      ["S3", "3", "car bodies", "A real BMW M4 F82, BMW E46 and Nissan 370Z"],
    ],
    tagline: "You don't play. *You drive.*",
    taglineMeta: ["Warsaw", "Opening 11 Dec", "7 rigs"],
    cta: "Book a drive",
    ctaSub: "from 49 zł · 15 min",
    cta2: "See the rigs",
    skip: "Skip intro",
    gear: "Gear",
    scroll: "Scroll",
  },
  home: {
    manifesto: "You don't play. You drive.",
    manifestoBody:
      "You sit in a *real car*, with a working steering wheel, a real seat, gauges and the iDrive system. *The only simulators like this in all of Europe.*",
    stats: [
      ["7", "rigs in the venue"],
      ["3", "motion platforms: 2× 5DOF, 1× 6DOF"],
      ["3", "full car bodies: BMW M4 F82, BMW E46 and Nissan 370Z"],
    ],
    rigsEyebrow: "Rigs",
    rigsTitle: "Pick *your ride.*",
    rigsLead: "Every rig is booked on its own. *You pick the seat* on the venue map.",
    from: "from",
    soon: "Soon",
    reelEyebrow: "In action",
    reelTitle: "From the track *to the venue.*",
    howEyebrow: "How it works",
    howTitle: "From click to lights out: *2 minutes.*",
    steps: [
      ["Pick a duration", "15 to 120 minutes. Longer? Call us."],
      ["Choose a rig", "The venue map shows what's free."],
      ["Pay with BLIK", "Or a fast bank transfer. We hold the slot for 10 minutes."],
      ["Hit the track", "Your booking code comes by email. We'll text you 2 hours before the start."],
    ],
    pricingEyebrow: "Pricing",
    pricingTitle: "You pay for *minutes on track.*",
    pricingCta: "Full pricing",
    galleryEyebrow: "From the garage",
    galleryTitle: "What it looks like *inside.*",
    shopEyebrow: "In-store shop",
    shopTitle: "Wheels and *Himera merch.*",
    shopLead: "Wheels made from *real car wheels*. Try them here first, then buy. At the opening, *Himera merch* too.",
    shopCta: "See the shop",
    finalTitle: "Poland's first *pit lane* of its kind.",
    finalLead: "Warsaw, from 11 Dec. *Book your drive* before someone else does.",
  },
  footer: {
    rights: "All rights reserved.",
    legal: { terms: "Terms", privacy: "Privacy policy", cookies: "Cookies" },
    contact: "Contact",
    addressSoon: "Address announced before opening",
    phoneSoon: "Phone number coming soon",
    longer: "Sessions over 120 min and full-venue hire are arranged by phone.",
    madeFor: "Tirenders × 2Real Simracing",
  },
};

export const dicts = { pl, en };
export type Lang = keyof typeof dicts;
export type { Dict };
