# #831 — recenzja mechaniki i plan 831-A

**Stan:** przyjmuję diagnozę Recenzenta. A-1 i A-2 po doprecyzowaniu są podstawą 831-A. A-5 i część A-7 stanowią warunki zgodności. Pozostałe kryteria opisują kolejne zadania albo kontrolę znanego błędu. Zmieniam wcześniejszą rekomendację pominięcia Path w dice2 Combination: mandat 831-A obejmuje naprawę odczytu, więc oba pola mogą mieć pełną zgodność ze zwykłą Discipline Power.

**Dowód:** czysty upstream `fc15340ee24fddd1102cb1d3bc05df201f0b801c`. Do wcześniejszej macierzy 128 kontekstów dołączyłem niezależną próbę skupioną na pustym drugim lub pierwszym slocie. Node 22.23.2, 5/5 testów charakteryzujących wydanie, 44 karty w atrapie czatu. Test używa produkcyjnego SetupItem, RollDialog, DialogPower i DiceRoller. Wyrenderowano sekcję formularza z prawdziwego szablonu Handlebars, z zastępczymi helperami Foundry. Przeniesienie dokumentów, F5 i działanie zapisu formularza wymagają osobnego odbioru w Foundry. [Wyniki Node](./recenzja-831-a.tap) · [Odczyty poszczególnych rzutów](./recenzja-831-a-pomiary.json) · [Test](./recenzja-831-a.test.mjs)

| Dane Combination na bazie | PC Vampire | Legacy Vampire | Wniosek do odbioru |
|---|---:|---:|---|
| Conscience 4, drugi slot pusty | 4d10 | 4d10 | Użytkownik tworzy *Eye* bez dodawania Atrybutu. |
| Pierwszy slot pusty, Conscience 4 | 4d10 | 4d10 | Kontrola obu pól. |
| Własna Road 6, drugi slot pusty | 6d10 | 6d10 | Nazwa własna z obu modeli, trudność 4 ustawiona przez MG. |
| Pierwszy slot pusty, własna Road 6 | **0d10**, brak nazwy Road | 6d10, właściwa nazwa | Po poprawce oba wyniki muszą wynieść 6d10. |
| Road 6 + Wits 3 | 9d10 | 9d10 | Kontrola kolejności. |
| Wits 3 + Road 6 | **3d10** | 9d10 | Po poprawce 9d10 na obu. |
| Manipulation 2 + klucz selfcontrol z etykietą Instinct 3 | 5d10 | 5d10 | Dialog pokazuje Instinct. |

Powyższe odczyty powtórzono dla `disciplinepower`. W czystym dialogu pusta pierwsza składowa może pozostawić widoczne „(0) + …”; w podstawowym kontrakcie sprawdzamy wkład, nazwę aktywnej cechy i policzone kości. Ewentualna kosmetyka tej prezentacji wymaga osobnego uzgodnienia.

## Ocena siedmiu kryteriów

| Kryterium | Ocena względem macierzy i wymagane doprecyzowanie |
|---|---|
| A-1 — przenośna Combination | **Przyjąć.** Dla samodzielnego, rzutowalnego Power oba elementy select są renderowane. W 5th i 20th na wydaniu oba mają pustą opcję, oba nie mają Path ani wampirzych Cnót. Właściciel PC może maskować lukę w dice1 przez dopisanie posiadanej Advantage. Porównać obie listy wartości i etykiet ze zwykłą Discipline w tym samym kontekście, zachować istniejące opcje Atrybutów w dice2. Potwierdzić zapis w edytowalnej paczce i katalogu. |
| A-2 — moralność i jej nazwa | **Przyjąć z testem nazw.** Czytać efektywny roll właściciela, również 0. PC przechowuje nazwę w system.label osadzonej Advantage; może to być klucz lokalizacji lub tekst MG. Legacy używa także pary label=custom i custom z treścią. Wzorcowy rekord PC z własną nazwą wpisać zgodnie z edytorem Advantage, bez wymyślania pola system.custom. Udany rzut z pierwszego pola nie wystarcza do odbioru drugiego. |
| A-3 — Gift i Honor | **Zasadne dla następnego etapu.** Firm Stance używa Honor jako całej puli. Na wydaniu z permanent 4, temporary 9 i zapisanym roll 0 otrzymałem 0d10 na obu modelach; przy Wits 3 wynik wyniósł 3d10. Reguła wydania nie czyta tu permanent. Odczyt stałego Honor nie wymaga zmiany useroll. |
| A-4 — premie | **Rozdzielić.** Dla Trick Shot potrzeba dwóch składników i Glory jako dodatkowej premii. Przy Dexterity 3 i Firearms 2 zmierzyłem 5d10, a po ręcznym +4 dostałem 9d10 na obu arkuszach. Taki wynik sam nie dowodzi powiązania z Glory. Shining Sigils wymaga ponadto rozliczenia zasobu sceny. Oba tematy wykraczają poza A. |
| A-5 — strona i etap | **Przyjąć jako granicę A.** *Moment of Grace* wykorzystuje Road użytkownika do liczby kości; Road celu daje ręcznie ustawioną trudność. Wymogi Dyscyplin, koszt, cechy celu i kolejne etapy nie są składnikami puli. |
| A-6 — Hunter | **Zależność zewnętrzna.** Edge już zapisuje Cnotę w dice2 na samodzielnym Itemie; sama Zeal nie wymaga nowej opcji w dice1. Baza ma osobny problem wartości na PC. Oddzielić charakterystykę fc15340 od oczekiwań po #1541. |
| A-7 — zgodność | **Przyjąć w zakresie diffu.** Sprawdzić pozostałe selektory, dotychczasowe niepuste klucze, źródła i własną Advantage. Świadomą zmianą wspólnego czytnika jest też prawidłowy Path w dice2 na już zapisanej zwykłej Discipline lub generic Power. Dla zapisu liczyć wyłącznie operacje Actor/Item; utworzenie wiadomości jest częścią rzutu. |

Źródła rozróżnienia Honor/Glory: [Firm Stance](https://www.wyrmfoe.com/2650/firm-stance/) i [Trick Shot](https://www.wyrmfoe.com/387/trick-shot/). Kluczowa jest rola cechy w konkretnej czynności. Rank jako budżet do rozdania i Wisdom jako zasięg nie stanowią trzeciego sposobu wyboru wartości dice1/dice2. Dla Moment of Grace pozostaje odnotowane przez Recenzenta ograniczenie bibliograficzne dotyczące strony oryginału.

## Ocena dziewięciu testów

| Test | Decyzja dla 831-A |
|---|---|
| T-1 Eye | **Wymagany.** Na Itemie bez aktora wybrać `conscience`, zostawić drugie pole puste, potwierdzić surowe klucze po zapisie i otwarciu, skopiować na oba modele. 4d10 przy trudności 6. W dwóch językach porównać identyfikator oraz etykietę właściwą dla aktora. Prerekwizyty pozostają poza pulą. |
| T-2 Moment of Grace | **Wymagany, uzupełnić.** Dodać samą Road kolejno w obu slotach, oprócz pary z Wits. Odczytać nazwę i faktyczne kości. Osobno sprawdzić zero i brak osadzonej Path; brak ma bezpiecznie dać zerowy wkład. Road celu 7 to kontrola reguły przy stole, bez wymagania automatycznej blokady aplikacji. |
| T-3 aliasy | **Wymagany jako zgodność.** Self-Control i Instinct współdzielą klucz, podobnie Conscience i Conviction w selektorze Dyscyplin. Oczekiwanie to nazwa aktualnej cechy aktora i poprawna pula. Porównałem produkcyjne listy Discipline z danymi en/de: obie etykiety Conscience/Conviction zapisują identyczne value. Na aktorze używającym Conviction dialog i dane karty czatu pokazują Conviction lub Überzeugung; dla Instinct pokazują Instinct lub Instinkt. Nie można obiecać odtworzenia osobnego wyboru etykiety z zapisu power.system.dice1/dice2. Ten format nie koduje zakazu zastąpienia Conscience przez Conviction specyficznego dla Eye; wymóg pozostaje w opisie. |
| T-4 Firm Stance | **Osobny etap Honor.** Zacząć od samego Honor, potem dodać kotwicę 3 i przejście 4→0→4. Stała, tymczasowa i dawny roll muszą mieć różne wartości. Na tym etapie pożądane 4d10 nie jest kryterium wypuszczenia A. |
| T-5 Trick Shot / Shining Sigils | **Dwa niezależne testy poza A.** Dla dynamicznego Glory zmienić stałe 4→2 bez edycji ręcznego bonusu i sprawdzić 9→7. Dla Rank po przydziale +2 i +1 spróbować wykorzystać czwartą kość w tej samej scenie. |
| T-6 Passion / Enemy Ways | **Kontrole negatywne.** Liczyć 5d10. MG ustawia trudność lub odczytuje zasięg z reguły. Na dwóch slotach #831 aplikacja nie obiecuje śledzenia celu ani promienia na mapie. |
| T-7 Edges | **Charakterystyka bazy, oddzielny odbiór po #1541.** Na bazie PC Wits 3 + Zeal 4 daje 4d10, legacy 7d10. Wskazane przez Recenzenta 7/4 po naprawie dotyczy odpowiednio rzutu łączonego i pojedynczego. Ustawić różne Mercy/Vision/Zeal, by wykryć pomylony klucz. |
| T-8 specjalne dialogi | **Kontrola regresji.** Macierz potwierdza Spirit Charm, Art 2 + Realm 3 = 5 i Arcanoi z Atrybutem 3 + rodzicem 2 = 5. Rota korzysta z osobnego dialogu; próba 831 nie zmierzyła tej konkretnej Roty, oczekiwane 3d10 pozostaje do sprawdzenia. Hekau z Ability 4 i rodzicem 2 na bazie daje PC 2, legacy 6. |
| T-9 stare Itemy i właściciel | **Wymagany dla Combination/Discipline.** Użyć dwóch aktorów z różną moralnością, przeciągnąć ten sam wpis, rzucić na obu, zmienić wartość tylko pierwszemu i powtórzyć po F5. Porównać źródło dokumentów po obu rzutach i rejestr prób zapisu w fazie odczytu. Część Renown przenieść do testów Honor. |

## Minimalny plan 831-A

1. Na czystej bazie dodać testy czerwone dla obu statycznych list Combination bez właściciela i dla Path w dice2 PC. Zachować kontrolę pustego pola, porównać z Discipline w ustawieniach 20th i 5th oraz z osadzonymi Itemami. Najważniejsza asercja dotyczy przenośnej definicji, zanim gracz przeciągnie ją na postać.
2. W dwóch istniejących warunkach selektorów dopisać wyłącznie `wod.types.combination` do rodziny zwykłej Discipline. Zachować klucze, etykiety, grupowanie oraz dotychczasową kolejność. Daje to Path i V w dice1; Atrybuty wybranej edycji, Path i V w dice2. Nie powielać tablic opcji ani rozszerzać warunków Gift, Rite czy Edge.
3. W `DialogPower` użyć jednego odczytu Path dla obu slotów zwracającego wartość i nazwę. Dla PC wziąć dane Advantage Path z dotychczasowej mapy `advantages.path.system` (lub istniejącego API po uzgodnieniu kontraktu); dla legacy z `advantages.path`. Obsłużyć własną nazwę w formacie danego modelu i brak danych. Przydział do attributeValue/Name albo abilityValue/Name pozostaje lokalny dla slotu. Używać tej reguły tam, gdzie dialog już interpretuje zapisany klucz path. Daje poprawny odczyt starych Discipline i generic Power bez rozszerzenia ich selektorów.
4. Odseparować trzy warstwy odbioru nazwy: formularz definicji mocy pokazuje przenośną etykietę Path; dialog i karta czatu pokazują aktualną Road właściciela; wiersz na arkuszu PC ma osobny szablon czytający płaski kształt legacy. Odbiór powinien jawnie wskazać, czy wymaga także tej ostatniej powierzchni. Jeśli tak, skorzystać z tego samego odczytu w dotkniętym wierszu, bez przebudowy wszystkich arkuszy.
5. Odbiór obejmuje T-1/2/3/9, kontrolę innych list i bazowych dialogów, pełny npm test i próbę ze świeżym oraz starym Itemem w Foundry 14.371. Źródła, useroll, koszty, mechanika rzutu, rozliczenie Renown i zmiany #1541 pozostają poza proponowanym diffem.

[Selektory](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/select/power-roll.js#L156) · [Pierwszy slot Path](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L442) · [Drugi slot Path](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L664) · [Etykieta Advantage PC](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/templates/items/advantage-sheet.hbs#L46) · [Wiersz listy PC](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/templates/actor/parts/power_listpower.hbs#L26)


## Różnice względem pierwszej macierzy i punkt oczekujący

- Przyjmuję rozszerzenie o Path w dice2 Combination, razem z naprawą wspólnego odczytu. Sama symetria selektorów była niewystarczająca. Przykład samodzielnej Road jest lepszym testem podstawowym niż suma z Wits; suma pozostaje kontrolą obu kolejności.
- Przyjmuję Firm Stance jako wystarczający konkretny przypadek bezpośredniego Honor. Odpada moje wcześniejsze pytanie o przykład takiego Daru. Dla Trick Shot potrzeba dodatkowego składnika względem kompletnej puli; zgoda na Honor nie stanowi zgody na automatyzację tego modyfikatora.
- Uściślam T-1/T-3: na opisie mocy można zachować podręcznikowe wymaganie Conscience. Etykieta wybrana w edytorze z dwóch opcji o tej samej wartości nie zapisuje na Itemie osobnej tożsamości Cnoty. Test nazwy dotyczy cechy właściciela.
- W chwili sporządzenia tej recenzji kontrakt był w przygotowaniu. **Późniejsze porównanie opublikowano w [recenzji kontraktu](./contract-review.md).** Do porównania w pierwszej kolejności: zakres parytetu obu selektorów, wspólny odczyt Path na istniejących mocach, powierzchnie wyświetlania nazwy, zachowanie pustych slotów oraz granica Renown/Hunter.
