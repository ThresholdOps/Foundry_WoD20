# #831 — Expand Roll Trait Options

**Rekomendacja do recenzji:** udostępnić na Combination trzy istniejące klucze wampirzych Cnót w obu polach, Road/Path w pierwszym i Atrybuty wybranej edycji w drugim. To pozwala autorowi kompendium skonfigurować wskazany w zgłoszeniu rzut Conscience. Proste zrównanie obu list Combination z Discipline Power wystawiłoby również błędnie liczoną opcję Path w drugim polu PC. Renown wymaga osobnego ustalenia wartości używanej do rzutu.

**Baza.** Zdalne `refs/heads/main` i lokalny czysty checkout wskazały `fc15340ee24fddd1102cb1d3bc05df201f0b801c`, WoD20 7.6.0. Diagnostyka używa tej rewizji, łącznie z jej zachowaniem Cnót Łowcy. Autor wymienia Road Ratings, Virtues i Renown oraz podaje przykład Combo Discipline z Conscience. Komentarz Johana dotyczy nakładu pracy i terminu. Wątek nie przypisuje wszystkich cech do wszystkich typów mocy ani nie wybiera między stałym i tymczasowym Renown. [Issue i komentarz](https://github.com/JohanFalt/Foundry_WoD20/issues/831)

## Co faktycznie wyświetla edytor Power

Listy zależą przede wszystkim od `item.system.type`. W tabeli **A** oznacza Atrybuty świata z konfiguracji 20th albo 5th. **Z** oznacza katalog Talentów, Umiejętności i Wiedz z konfiguracji oraz `custom`, odwołanie do osadzonej Zdolności przez `secondaryabilityid`. Zwykła lista Z pomija Technology w Skills i Research w Knowledges. **W** oznacza Willpower. **V** oznacza klucze `conscience`, `selfcontrol`, `courage`. Conviction i Instinct mają osobne etykiety, lecz zapisują odpowiednio `conscience` i `selfcontrol`. Każdy selektor ma też pusty wybór.

| Typ Power | dice1 w edytorze | dice2 w edytorze | Zachowanie szczególne |
|---|---|---|---|
| Discipline Power | A, W, Path, V | Z, A, Path, V | PC i legacy inaczej odczytują Path w drugim polu |
| Combination | A, W | Z | Ten sam konstruktor DisciplinePower i ten sam dialog co wyżej |
| Ritual | A, W | Z | Osobny RitualPower |
| Gift, Rite | A, W, Rage, Gnosis | Z | Oba przechodzą przez Gift |
| Spirit Charm | Rage, Gnosis, W | tylko pusty wybór | Wczesny powrót z obu selektorów; bez dopisywania cech PC |
| Generic Power | A, W, Glamour/Mana, Nightmare, Banality, Rage, Gnosis, Path, V | Z, Mercy, Vision, Zeal, A, Path, V | Mana i Glamour zapisują ten sam klucz `glamour` |
| Edge Power | A, W | Z, Mercy, Vision, Zeal | `useroll=false` nie usuwa Cnoty z tej statycznej listy |
| Lore Power, Horror, Exalted Charm, Exalted Sorcery | A, W | Z | Odrębne typy; ostatnie dwa korzystają z ExaltedPower |
| Arcanoi Power, Numina Power | A, W | pole ukryte | Gdy zapisane dice2 jest puste, jego wkład daje `system.value` nadrzędnej mocy |
| Hekau Power | A, W, Z | pole ukryte | Jak wyżej. W dice1 dodatkowo pomijane jest Technology w Talents. Na PC Zdolność w tym polu może stracić swój wkład |
| Art Power | brak swobodnych selektorów | brak swobodnych selektorów | Konstruktor narzuca Art + Realm; zwykły rzut używa rangi Art i najniższej wybranej kwalifikującej się Realm. Unleashing ma odrębną ścieżkę |

**Moc osadzona na PC.** Z wyjątkiem Spirit Charm generator dopisuje do dice1 osadzone Advantage z prawdziwym `settings.useroll`, według `system.id`, z pominięciem już obecnych wartości. Ten krok nie wymaga `isvisible`. Stąd Conscience jest do wyboru w pierwszym polu Combination na standardowym PC Vampire. Ta sama moc w katalogu świata, w paczce samodzielnych Itemów lub na legacy Vampire tego dodatku nie ma. Dice2 nie odczytuje listy osadzonych Advantages. Brak aktora podczas edycji paczki jest normalny. Po przeniesieniu mocy na aktora zapisane klucze interpretuje dialog tego aktora. [Edytor](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/items/template/item-sheet.js#L88) · [Selektory](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/select/power-roll.js#L15) · [Warunek formularza Power](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/templates/sheets/power-sheet.html#L417) · [Ukrywanie dice2](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/templates/sheets/parts/power_rollable.html#L18)

**Granice wspólnego selektora.** Wygenerowanie listy nie gwarantuje obecności pola. Dla Art generator produkuje m.in. Glamour/Mana, Nightmare i Banality, ale formularz Power nie załącza dla Art tych kontrolek. Przy niepustym dice2 zapisanym w danych Arcanoi, Numina lub Hekau dialog najpierw próbuje odczytać wskazaną cechę; automatyczny odczyt rodzica jest gałęzią dla pustego dice2. Rote ma dialog Arete, nadrzędne kontenery mocy mają czynności sortowania, a ścieżka `disciplinepathpower` w tym dispatcherze jest zakomentowana.

Ten sam selektor obsługuje także inne rodzaje Itemów. Other Trait na PC dodaje w dice1 widoczne Advantages również z `useroll=false`; na legacy używa flag aktora, m.in. Rage, Gnosis, Glamour/Mana, Banality, Nightmare, Faith, Torment, Path i Cnót, a u Mage również Arete. Shapeform dodaje Essence, Treasure zasoby Podrzutka, Relic Faith, Device/Talisman/Trinket Arete. Item i Trait po kliknięciu otwierają własne dialogi. Rozszerzenie warunku wspólnego dla wszystkich konsumentów zmieniłoby także te formularze. [Rozdzielenie dialogów](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/action-helpers.js#L98)

## Jak cecha trafia do puli

| Cecha | PC Actor | Legacy |
|---|---|---|
| Atrybut | Oba pola czytają `attributes[key].total` i dodają premię do kości Atrybutu. Surowe `value` służy m.in. do oceny specjalizacji. | Tak samo. Zapisany Atrybut można wykorzystać w dice2 także w typie, który nie pokazuje go w menu. |
| Zdolność | API szuka osadzonej Ability. Czyta `system.value`. W dice1 zapisuje ją do **abilityValue**, więc następnie dice2 lub ranga rodzica mogą nadpisać wynik. | Czyta `abilities[key].value`; dice1 i dice2 zapisują się osobno. |
| `custom` | W obu polach specjalny odczyt osadzonego Itemu po ID, z `system.value`; dla obu pól przewidziano pojedyncze `secondaryabilityid`. Na liście dialogu PC są widoczne Ability z `ispower`. | Odczyt osadzonego Itemu jak na PC, lista ze struktury `listdata.powerAbilities`. |
| Zwykła Advantage | W obu polach po Atrybucie i Ability API czyta `advantage.system.roll`. Odczyt nie wymaga flagi `useroll`; brak trafienia nie tworzy cechy. | Dice1 czyta `advantages[key].roll`, jeśli istnieje. Dice2 nie ma analogicznego ogólnego odczytu. |
| Cnota | Osadzony Advantage po kluczu. Wartość zależy od danych tego Itemu. | W obu polach oddzielny odczyt `advantages.virtues[key].roll`. Dla V20 i Łowcy kalkulacja legacy wyprowadza go z permanent. |
| Road/Path | Dice1 czyta `advantages.path.system.roll` ze skopiowanej mapy. Dice2 specjalną gałęzią czyta `advantages.path.roll`, co przy normalnej mapie PC daje **0** i omija wyszukanie osadzonego Itemu. | Oba pola czytają `advantages.path.roll`, które kalkulacja wampira ustawia z `permanent`. |
| Renown | Osadzone Advantages. W paczce Werewolf Glory, Honor, Wisdom i Rank mają `useroll=false`, zapasowe `roll=0`. Zmiana permanent Glory na 4 nie przelicza tego pola. | Odrębna gałąź `system.renown`. Glory, Honor i Wisdom przechowują permanent i temporary; Rank jest osobną liczbą. Dialog nie odczytuje tej gałęzi w żadnym polu. |

Zwykła Advantage PC ze standardowym liczeniem może używać permanent, temporary, ich sumy lub minimum. Zależy to od `usepermanent`, `usetemporary`, `usebothrolls` i ustawienia świata `rollSettings`. Przy `useroll=false` ten blok pozostawia dotychczasowe `roll`. Są też specjalne kalkulacje, np. Willpower w trybie 5th. Legacy liczy zależnie od linii: Rage i Gnosis według ustawienia świata; Path i wampirze Cnoty z permanent; Arete, Faith, Balance i Exalted Essence z permanent; Nightmare z temporary. Sama obecność pola roll w szablonie nie gwarantuje jego powiązania z kropkami. Aktywacja Power dodaje również istniejące modyfikatory trudności, bonusy i karę za rany; diagnoza używa neutralnych modyfikatorów. [Dialog](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L330) · [Drugi slot Path](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L664) · [Ability PC w pierwszym slocie](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L535) · [Przeliczenie Itemu](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/items/data/wod-item-base.js#L296)

## Modele postaci

Katalog w `matrix.json` zawiera osobny rekord każdego z 115 dostarczonych Splatów PC (z ID, co odróżnia m.in. szablony o tej samej nazwie), każdego z 12 typów legacy oraz Itemu bez aktora. Postacie dwóch linii mogą pokazywać różne listy na karcie PC nawet przy identycznym `system.type` mocy. Poniżej przykłady, które wpływają na decyzję o rozszerzeniu.

| Rodzina arkusza | Dane istotne dla wyboru i rzutu |
|---|---|
| Mortal | PC zależy od Splatu: np. Ghoul ma Path i trzy Cnoty; Kinfolk ma Gnosis. Legacy Mortal dziedziczy wspólne pola, również wampirze Cnoty. Obecność klucza w danych nie oznacza, że Narrator włączył go na karcie. |
| Vampire | Standardowy PC ma Path, Willpower, Blood Pool i trzy Cnoty. PC Kindred of the East ma inny zestaw, m.in. Dharma, Hun, P'o, Yin i Yang. Legacy ma płaskie zasoby i zagnieżdżone Cnoty. |
| Werewolf, Changing Breed | Rage/Gnosis/Willpower i odrębne Renown. PC Rokea ma m.in. Valor, Harmony, Innovation; Nagah z grupy renown ma tylko Rank. Legacy Changing Breed współdzieli klucze Garou, a nazwy dla ras zmienia funkcja arkusza. |
| Mage | Arete, Quintessence i Paradox na standardowym PC; Sorcerer ma inny zestaw. Numina używa dialogu Power, zwykła Rota używa Arete Casting. |
| Changeling | Glamour, Banality i zależnie od Splatu Nightmare. Art używa własnej pary Art/Realm; Hsien na PC ma m.in. Yugen i Tao. |
| Hunter | Na wydanej bazie Cnota PC może mieć permanent 4 i roll 1. Legacy Wits 3 + Zeal 4 daje 7; na bazowym PC daje 4. To próba rozdzielająca #831 i #1540. |
| Demon | Faith i Torment; m.in. inne Cnoty dla Earthbound. Lore Power zachowuje bazowe menu; sam typ aktora nie dopisuje zasobów do obu pól. |
| Wraith | Pathos i Corpus, a dla PC Shadow np. Angst; Orpheus używa m.in. Vitality i Spite. Arcanoi przy pustym dice2 dodaje rangę rodzica, Horror ma zwykłe dwa pola. |
| Mummy | Balance i Sekhem. Hekau pozwala wybrać w dice1 Zdolność, co ujawnia nadpisanie jej wkładu na PC. |
| Exalted | Essence, Essence Pool i zależnie od wariantu Limit Break/Limit. Exalted Charm i Sorcery mają zwykły dialog; wczesny powrót selektora dotyczy Spirit Charm. |
| Creature | Legacy ma m.in. Essence bez pola roll w szablonie i Torment. Spirit Charm udostępnia dokładnie Rage, Gnosis i Willpower. Ogólna moc Creature ma szerszą listę. Szablony PC i warianty legacy ujęto według rzeczywistych danych danej rewizji. |

[Model PC](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/datamodel/pc-actor-datamodel.js) · [Mapa Advantages](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/data/wod-actor-base.js#L264) · [Szablony legacy i Renown](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/template.json#L934) · [Nazwy według rasy](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/data/wod-actor-base.js#L1834)

## Wyniki i odtworzenie

Node 22.23.2. Pełny upstream: 448/448. Osobna diagnostyka: 7/7, 1738 zapisów w atrapie czatu z policzonymi obiektami rzutu 1d10. Każdy badany rzut przechodzi przez produkcyjne `ActionHelper.RollDialog → getData → _rollPower → DiceRoller`. Atrapy obsługują Foundry, renderowanie okna, wiadomości i wyniki kostek. Test wywołuje akcję z datasetem kliknięcia. Nie mierzy fizycznego kliknięcia, uprawnień przeglądarki ani pełnego cyklu instalacji Splatu. Paczka jest odczytywana z tymczasowej kopii LevelDB. W szerokiej próbie zasoby PC mają wartości z paczki; dla legacy istniejącym polom roll nadano kontrolne 4, aby odróżnić odczyt od pominięcia. To pomiar sposobu odczytu, a nie twierdzenie o początkowych statystykach wszystkich bohaterów.

| Kontrolowana konfiguracja | PC, d10 | Legacy, d10 |
|---|---:|---:|
| Combination, Conscience 4 + Wits 3 lub odwrotnie | 7 | 7 |
| Combination, Path 5 + Wits 3 | 8 | 8 |
| Combination, Wits 3 + Path 5 | 3 | 8 |
| Gift, Glory permanent 4 + Wits 3 lub odwrotnie | 3 | 3 |
| Gift, Wits 3 + Rage 4 podane w dice2 | 7 | 3 |
| Hekau, Alertness 4 + rodzic 2 | 2 | 6 |
| Edge, Wits 3 + Zeal permanent 4 | 4 | 7 |

Kontrolny zwykły Art na legacy z Art 2 i wybraną Realm 3 dał 5 kości, mimo wpisania Wits i Path w danych testowego Itemu. Osobne testy wykazały działanie obu kolejności Conscience na obu arkuszach i obecność lub brak dokładnego klucza w selektorze.

Uruchomienie lokalne: `NODE=node ./run.sh` w katalogu raportu. Można wskazać inny checkout przez `WOD_REPO` i zainstalowany moduł classic-level przez `CLASSIC_LEVEL`. Skrypt weryfikuje SHA i czystość śledzonych plików. Powstają `probe.tap` oraz `matrix.json`. W macierzy `contexts[].20th/5th[type]` to dwa indeksy do `lists`, w kolejności dice1/dice2. Element listy to [klucz, klucz lokalizacji lub placeholder, grupa]. `probes[klucz]` wskazuje dwa pomiary w `rolls`: cecha w pierwszym i w drugim slocie obok Wits 3. Przykład odczytu dla niezależnego recenzenta:

```sh
jq '. as $m | .contexts[] | select(.name=="Vampire [modern]") | .["20th"].combination | map($m.lists[.])' matrix.json
```

## Najmniejsza uzasadniona implementacja

1. W dwóch generatorach list wykorzystać te same istniejące identyfikatory, tłumaczenia i grupowanie co w Discipline Power. Dla Combination dodać w dice1 Path i V. W dice2 dodać A i V. Zachować statyczny wybór w kompendium i dotychczasowe uzupełnianie dice1 przez aktora PC. Nie uzależniać przenośnej definicji mocy od aktualnego właściciela.
2. Dołączyć testy zgodności list dla PC, legacy i Itemu bez aktora, oraz liczby kości obu kombinacji Conscience/Wits i Path w dice1. Jako kontrole granicy zachować obecne menu Spirit Charm, Gift, Rite i Edge. W Brave: skonfigurować w kompendium jedno Combination Wits + Conscience, przeciągnąć na PC Vampire i legacy Vampire, wykonać oba rzuty, po F5 odczytać zachowane klucze i 7 kości przy Wits 3/Conscience 4.
3. Decyzję o Path w dice2 uzależnić od osobno uzgodnionego skorygowania odczytu mapy PC. Ten błąd dotyczy również wydanego Discipline Power. Dla Renown ustalić ze zgłaszającym lub Johanem przykład konkretnej mocy, pożądany slot i to, czy chodzi o permanent, temporary, czy Rank. Na tej podstawie zaprojektować odczyt lokalny dla danego rodzaju mocy i uwzględnić rasy z innymi nazwami. Propozycja pierwszego etapu obsługuje Combo Discipline z opisu, a całe #831 pozostaje częściowo otwarte.
