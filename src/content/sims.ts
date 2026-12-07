// Opisy stanowisk od salonu („Opisy symulatorów”, 7.12.2026). Teksty klienta, lekko skrócone pod stronę.
// *słowo* = akcent (Rich/Split). Formuła 1 nie ma jeszcze długiego opisu.

export type SimStory = {
  kicker: string;
  title: string;
  body: string[];
  gear: string[];
  cta: string;
  facts?: [string, string][]; // duże liczby na stronie stanowiska
};

export const SIM_STORIES: Record<string, SimStory> = {
  dof6: {
    kicker: "Najmocniejsze wrażenia",
    title: "Symulator 6DOF. *Cały kokpit w ruchu.*",
    body: [
      "Siadasz w kokpicie osadzonym na *sześciu siłownikach*, które poruszają całą konstrukcją. Ten „koszyk”, w którym siedzisz, reaguje na wszystko, co dzieje się z samochodem.",
      "6DOF to sześć stopni swobody: trzy kierunki przesunięcia i trzy rodzaje obrotu. Razem oddają hamowanie, przyspieszanie, zakręty i każdą nierówność nawierzchni.",
      "Wjeżdżasz na tarkę i czujesz jej rytm. W drifcie kokpit podkreśla zmianę kierunku i przenoszenie ciężaru. Przy dobiciu zawieszenia dostajesz *wyraźny impuls*. Na pełnej te detale zmieniają całą jazdę.",
    ],
    gear: ["Platforma 6DOF na sześciu siłownikach", "Baza kierownicy Simucube 2 Pro", "Pedały Simagic P1000", "Hydrauliczny hamulec ręczny", "Shifter Fanatec ClubSport"],
    cta: "Zarezerwuj 6DOF",
    facts: [["6", "stopni swobody"], ["6", "siłowników"], ["2 Pro", "Simucube"]],
  },
  "dof5-a": {
    kicker: "Platforma ruchu 5DOF",
    title: "5DOF #1. *Simucube pod rękami.*",
    body: [
      "Platforma o *pięciu stopniach swobody*. Ruch kokpitu dopowiada to, czego nie widać na ekranie: hamowanie, zakręty i reakcje auta na nierówności.",
      "Siły na kierownicy oddaje *Simucube 2 Pro*: czujesz obciążenie układu kierowniczego i moment, w którym auto traci przyczepność.",
    ],
    gear: ["Platforma ruchu 5DOF", "Baza kierownicy Simucube 2 Pro", "Pedały Heusinkveld", "Hydrauliczny hamulec ręczny Conspit"],
    cta: "Zarezerwuj 5DOF #1",
    facts: [["5", "stopni swobody"], ["2 Pro", "Simucube"]],
  },
  "dof5-b": {
    kicker: "Platforma ruchu 5DOF",
    title: "5DOF #2. *28 Nm na kierownicy.*",
    body: [
      "Druga platforma 5DOF stoi tuż obok pierwszej. *Zabierz znajomego*: dwa stanowiska, jeden wyścig, a po sesji na pewno będzie co porównywać.",
      "Tu pracuje baza *Simagic 28 Nm*. Do tego pedały Heusinkveld i hydrauliczny ręczny Conspit, więc skupiasz się na punkcie hamowania, płynnym gazie albo kontroli poślizgu.",
    ],
    gear: ["Platforma ruchu 5DOF", "Baza kierownicy Simagic 28 Nm", "Pedały Heusinkveld", "Hydrauliczny hamulec ręczny Conspit"],
    cta: "Zarezerwuj 5DOF #2",
    facts: [["5", "stopni swobody"], ["28 Nm", "Simagic"]],
  },
  "bmw-m4": {
    kicker: "Realizm zaczyna się przed ruszeniem",
    title: "BMW M4. *Prawdziwe auto przerobione na symulator.*",
    body: [
      "Prawdziwy fragment nadwozia BMW M4, kompletne wnętrze i *wyposażenie, które działa*. Siadasz w autentycznym aucie.",
      "Ustawiasz elektryczny fotel i kolumnę kierowniczą jak w samochodzie. Z nawiewów leci powietrze, przed Tobą pracuje oryginalny licznik, a pod prawą stopą masz *oryginalny pedał gazu BMW*.",
      "Działa iDrive z wyświetlaczami Sport Displays, przyciski radia i kierownicy. Oryginalną dźwignią zmieniasz biegi i przełączasz między manualem a automatem. Do jazdy bokiem czeka wkręcana hydrołapa ReverseLab.",
    ],
    gear: [
      "Fragment oryginalnego nadwozia BMW M4 z kompletnym wnętrzem",
      "Działający iDrive i Sport Displays",
      "Oryginalny, działający licznik",
      "Elektryczny fotel i regulowana kolumna kierownicza",
      "Działające nawiewy",
      "Oryginalna dźwignia biegów: manual i automat",
      "Działające przyciski radia i kierownicy, światła i podświetlenie zegarów",
      "Baza kierownicy Simucube 2 Pro",
      "Pedały Simagic P1000 i oryginalny pedał gazu BMW",
      "Wkręcany hydrauliczny ręczny ReverseLab",
    ],
    cta: "Zarezerwuj BMW M4",
    facts: [["iDrive", "działa"], ["2 Pro", "Simucube"], ["M/A", "skrzynia"]],
  },
  "bmw-e46": {
    kicker: "Od niego wszystko się zaczęło",
    title: "BMW E46. *30 000 km na liczniku.*",
    body: [
      "Nasz *pierwszy symulator* i kawałek historii salonu. Przejechaliśmy w nim z Wami już 30 tysięcy wirtualnych kilometrów i każdy z nich jest na jego prawdziwym liczniku.",
      "To *replika 1:1 BMW E46 właściciela salonu*, tego z naszego Instagrama. Widziałeś je w rolkach? Tu siadasz w jego symulatorowym bliźniaku.",
      "Charakterystyczne zegary E46, znajome przełączniki, działające nawiewy, światła i przyciski. Simucube 2 Pro, pedały Simagic P1000 i hydrauliczny ręczny do driftu. E46 ma za sobą tysiące zakrętów. *Następne dopisujesz Ty.*",
    ],
    gear: [
      "Replika 1:1 BMW E46 właściciela salonu",
      "Oryginalny kokpit E46 z działającymi zegarami",
      "Działające nawiewy, światła i podświetlenie licznika",
      "Działające przyciski radia i kierownicy",
      "Baza kierownicy Simucube 2 Pro",
      "Pedały Simagic P1000",
      "Hydrauliczny hamulec ręczny",
      "Prawdziwy licznik zapisujący kilometry z symulatora",
    ],
    cta: "Zarezerwuj BMW E46",
    facts: [["30 000", "km na liczniku"], ["1:1", "replika"], ["#1", "pierwszy sim"]],
  },
  "nissan-370z": {
    kicker: "Nasz najgrubszy projekt",
    title: "Nissan 370Z. *Cały samochód. Z pasażerem.*",
    body: [
      "Cały Nissan 370Z przerobiony na symulator: nadwozie, wnętrze, fotel kierowcy i *prawy fotel dla pasażera*. Zabierasz kogoś ze sobą, a on przeżywa każdy zakręt obok Ciebie.",
      "Pracują oryginalne zegary, temperatura i chwilowe spalanie, a licznik nabija kilometry. Biegi zmieniasz *fabrycznymi łopatkami*, na kierownicy Simucube 2 Pro, pod ręką hydrauliczny ręczny.",
      "Z-ka robi wrażenie też z zewnątrz. Hamujesz: zapalają się *światła stopu*. Kierunkowskaz: widzą go wszyscy obok. Migasz długimi: odpowiadają prawdziwe reflektory.",
    ],
    gear: [
      "Cały Nissan 370Z zaadaptowany do symulatora",
      "Fotel pasażera: przejazd we dwoje",
      "Oryginalne zegary, temperatura i chwilowe spalanie",
      "Licznik zapisujący dystans z jazdy",
      "Fabryczne łopatki zmiany biegów",
      "Baza kierownicy Simucube 2 Pro",
      "Hydrauliczny hamulec ręczny",
      "Działające światła: stop, kierunkowskazy, długie",
    ],
    cta: "Zarezerwuj Nissana 370Z",
    facts: [["2", "miejsca"], ["100%", "auta"], ["STOP", "światła działają"]],
  },
};
