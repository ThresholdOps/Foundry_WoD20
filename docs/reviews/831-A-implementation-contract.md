# Kontrakt implementacyjny etapu 831-A, wersja 2

Moros, 2026-12-13. Kod systemu nie był zmieniany i nic nie poszło do upstreamu.
**Baza: upstream `JohanFalt/Foundry_WoD20` main `fc15340ee24fddd1102cb1d3bc05df201f0b801c` (7.6.0).** PR #1541 nie należy do bazy.
**Materiały Codexa:** fork `ThresholdOps/Foundry_WoD20`, gałąź `docs/831-evidence` @ `76337e7ebba49706daa8b5a68dc8ed3d25bcabe8`, katalog `docs/reviews/831-evidence/`.
**Wersja 1:** commit `52e95726ae0878b50a73b2ce98b397d2211e94c9` na tej gałęzi. Recenzja Codexa dała werdykt REWORK dla AC-2 i T-A1.
**Zmiany w v2:** AC-2, T-A1 i T-A3 brzmią teraz według doprecyzowań przyjętych przez Mandora 2026-12-13. Zakres §5.1 został dostosowany do AC-2. Doszły §0 (werdykty), §3.1 (Firm Stance) i §8 (próba v2). Pozostałe kryteria są bez zmian.
**Próby Node:**
- v1: `probe-831.test.mjs` (sha256 `7c9b1e56…483a`), na gałęzi `docs/architecture-7.4.0` @ 9b4a654, `docs/architecture/7.4.0/reviews/issue-831/`.
- v2: §8.

Node 22 z atrapami Foundry z `tests/helpers`. To nie jest Foundry.

## 0. Werdykt dla raportów Codexa

| Raport | Werdykt | Uzasadnienie |
|---|---|---|
| **Implementator:** `raport.md` (macierz 128 kontekstów, 1738 rzutów), z uzupełnieniem `recenzja-831-a.md` (44 rzuty pojedynczego pola) | **PRZYJĘTY** (diagnoza i plan końcowy) | Kluczowe liczby odtworzyłem niezależnie na fc15340 (§8). Dice2 Combination ma 51 pozycji, a Discipline Power 66, w 20th i w 5th, w każdym z trzech kontekstów. Brakuje 15 pozycji: 9 Atrybutów edycji, Path i 5 wpisów Cnót. Path w dice2 na PC daje 0 (sam) albo 3 (z Wits 3/Manipulation 3), a legacy daje poprawną wartość. Pierwotną rekomendację `raport.md`, czyli bez Path w dice2 Combination, autor sam wycofał w `recenzja-831-a.md`, bo kontrakt naprawia odczyt. Wycofanie jest słuszne. Ustalenia spoza 831-A (Hekau PC 2 vs legacy 6, Art, Arcanoi) przyjmuję jako charakterystykę bazy, bez weryfikacji. |
| **Recenzent:** `analiza-mechaniki.md` | **PRZYJĘTY z zastrzeżeniami co do źródeł** | Rozdział „bezpośredni składnik puli / premia / trudność / koszt / warunek” jest zgodny z moim §4. Granica 831-A (Path, Cnoty) jest uzasadniona przykładami: Eye of Unforgiving Heaven (sama Conscience), Moment of Grace (sama Road), Drawing Out the Beast. Zastrzeżenia: (1) Część odnośników prowadzi do kopii podręczników w serwisach bez widocznej licencji wydawcy (scribd, anyflip, pdfcoffee, studylib i inne). Strony nie są przez to wiarygodnie sprawdzalne. (2) Moment of Grace autor sprawdził tylko w opracowaniu pomocniczym, co sam przyznaje. (3) Odczyt Honor jako kropek stałych w Firm Stance to wnioskowanie z ogólnej reguły W20 (s. 250), a nie z tekstu Daru. Żaden z tych punktów nie zmienia 831-A. Dotyczą etapu Honor (§6). |
| **Recenzja kontraktu:** `contract-review.md`, REWORK | **ZASADNA** | Słusznie wykazała lukę w v1: AC-2 wymagało tylko Path i Cnót, więc formularz bez 9 Atrybutów w dice2 przeszedłby odbiór. Pozostałe uwagi przyjmuję zgodnie z doprecyzowaniami Mandora. |

Rozbieżności między raportami: brak w zakresie 831-A po wycofaniu przez Implementatora rekomendacji „bez Path w dice2”. Oba raporty zgadzają się, że Renown nie należy do 831-A.

## 1. Combination Disciplines: Path/Road i Cnoty w polach wyboru (VERIFIED, Node)

`getPowerDice1List` / `getPowerDice2List` (`module/scripts/select/power-roll.js`) dla `wod.types.combination`:

| Kontekst | dice1: Path / Cnoty | dice2: Path / Cnoty |
|---|---|---|
| Item na PC | tak, ale tylko przez doklejanie Zalet z `useroll=true` (`power-roll.js:171-189`) | **nie** |
| Item na legacy | **nie** | **nie** |
| Samodzielny Item (świat, kompendium) | **nie** | **nie** |
| Dla porównania: `disciplinepower`, wszędzie | tak (`power-roll.js:159-168`) | tak (`power-roll.js:242-263`) |

- Przyczyna: warunki `type === "wod.types.disciplinepower" || type === "wod.types.power"` nie obejmują `combination` (dice1 l. 159, dice2 l. 242).
- Rzut już działa: `DialogPower` dla `combination` z `path`/`selfcontrol` w dice1 albo w dice2 daje te same pule co `disciplinepower` (z wyjątkiem błędu z §2). Brakuje więc tylko wyboru, a nie obsługi rzutu.
- W edycji w kompendium Item nie ma aktora. Lista powstaje z `SelectHelper.SetupItem` (`select-helpers.js:93-94`) bez aktora, więc dla `combination` nie ma Path ani Cnót w żadnym polu.

## 2. Path w dice2 na PC (VERIFIED, Node)

| Pula (Manipulation 3 + Path 7) | PC | legacy |
|---|---|---|
| dice1 = Path | 7 | 7 |
| dice2 = Path (`disciplinepower` i `combination`) | **3** (Path = 0, brak nazwy) | 10 |

- Przyczyna: `dialog-power.js`, gałąź `dice2 == "path"` woła `_handleDice2Path` (ok. l. 661-672) **przed** gałęzią PC. Funkcja czyta kształt legacy: `this.actor.system.advantages.path?.roll` i `?.label`. Na PC mapa (`_prepareCharacterData`) ma `advantages.path.system.roll` i `.system.label`, więc `roll` = `undefined` → 0, `label` = `undefined`.
- dice1 jest poprawne, bo ma osobne `_handleDice1PathPC` (l. 331-333 → 439-450), czytające `.system`.
- Cnoty w dice2 na PC działają (Manipulation 3 + Self-Control 4 = 7), bo idą gałęzią PC przez `api.getAdvantage`.

## 3. Renown (W20)

### 3.1 Firm Stance
Według Mandora i `analiza-mechaniki.md` Dar pochodzi z **W20: Changing Ways**, s. 153 (Philodox). Philodox wydaje Willpower i rzuca **samym Honor**. Tego dodatku nie mam w folderze WoDv20, więc nie czytałem źródła pierwotnego. Status: INFERRED z dwóch źródeł wtórnych (wyrmfoe.com, raport Recenzenta). Mandor zlecił weryfikację w źródle pierwotnym później. **W W20 Core Dar nie występuje**, co potwierdza mój odczyt z v1.

### 3.2 Jak W20 Core używa Renown (VERIFIED odczytem PDF)
| Miejsce | Użycie | Klasa |
|---|---|---|
| s. 183, Trick Shot (Glass Walker, Level One) | gracz „adds his character's permanent Glory rating to his dice pool” | **premia do istniejącej puli** |
| s. 183, Fu Xi's Honor (Level Two) | za 1 Rage +1 kość do Atrybutów fizycznych za każdy punkt stałego Honor | **premia do Atrybutów (pula pośrednio), koszt Rage** |
| s. 279, konwersacja | Charisma + Empathy, „difficulty equal to the target's Glory Renown” | **trudność** |
| s. 142, 250 (wg Mandora) | wartości stałe i tymczasowe Renown, ranga | dane, nie pula |
| s. 277, 282, 373-377 | zyski i straty tymczasowego Renown, Bany totemów | **zmiana zasobu**, nie rzut |

W samym W20 Core wyszukiwanie wzorców „roll Glory/Honor/Wisdom”, „X + Glory”, „Glory + X”, „Renown roll” nie zwróciło żadnej puli, w której Renown byłby samodzielnym składnikiem (INFERRED: tekst z dwukolumnowego PDF-u, wzorce mogły przeoczyć sformułowania nietypowe).

### 3.3 Rozstrzygnięcie
- **Honor:** Firm Stance jest przykładem samodzielnej puli (wg źródeł wtórnych), więc Honor jako składnik dice1/dice2 Giftu ma uzasadnienie. To jest jednak **osobny etap** (§6, 831-C), poza 831-A, zgodnie z decyzją Mandora.
- **Glory:** jest premią do istniejącej puli (Trick Shot) albo trudnością. Należy do #1446, a nie do list.
- **Wisdom:** nie znalazłem samodzielnej puli. W materiałach Recenzenta Wisdom wyznacza zasięg (Enemy Ways). Nie trafia do list.
- **Rank:** wyznacza budżet kości na scenę (Shining Sigils wg Recenzenta) albo stanowi warunek. Nie trafia do list.

### 3.4 Defekt poboczny (VERIFIED, Node), poza 831-A
Na PC Glory, Honor i Wisdom **są** na liście dice1 Other Trait (`power-roll.js:94-99` dokleja wszystkie widoczne Zalety), ale rzut daje **0** kości przy dowolnej ocenie. Paczka ma `useroll=false` i `roll: 0`, a nic tego nie przelicza. To ten sam mechanizm co #1540, którego poprawka (#1541) obejmuje tylko Cnoty Łowcy. Rekomendacja: osobne zgłoszenie po scaleniu #1541 (decyzja Mandora). Tego nie poprawiać w 831-A.

## 4. Kategorie: składnik puli a pozostałe użycia

| Kategoria | Definicja | Mechanizm w systemie | Etap |
|---|---|---|---|
| Bezpośredni składnik puli | cecha jest dice1 albo dice2 („Manipulation + Self-Control”) | listy `power-roll.js` + `DialogPower`/`DialogRoll` | **831-A** (Path, Cnoty) |
| Premia do istniejącej puli | „dodaj X kości” albo „dodaj wartość cechy” (Trick Shot) | Bonus `*_dice_buff`, przyszły `advantage_dice_buff` | #1446 / 831-C |
| Trudność | trudność zależna od cechy (Glory celu) | `*_diff` albo ręczne pole trudności | poza #831 |
| Koszt | wydanie zasobu (Rage, Willpower, krew) | nie ma ogólnego mechanizmu | poza #831 |
| Warunek użycia | minimalna ranga, Renown, okoliczność | nie ma | poza #831 |

## 5. Kontrakt implementacyjny 831-A, v2 (ZAMKNIĘTY)

### 5.1 Zakres
1. `module/scripts/select/power-roll.js`: dopisać `wod.types.combination` do dwóch **istniejących** warunków rodziny Discipline Power (dice1 l. 159, dice2 l. 242). Nie powielać tablic opcji i nie zmieniać warunków innych typów. Skutek: dice1 Combination dostaje Path i Cnoty, a dice2 dostaje 9 Atrybutów wybranej edycji, Path i Cnoty. Obie listy Combination są wtedy identyczne z listami Discipline Power w tym samym kontekście.
2. `module/dialogs/dialog-power.js`: dla `dice2 == "path"` na PC czytać Path tak jak `_handleDice1PathPC`, czyli wartość z `advantages.path.system.roll` i etykietę z `advantages.path.system.label` (klucz lokalizacji albo tekst wpisany przez MG). Legacy bez zmian. Ta poprawka dotyczy także istniejących Discipline Power i generic Power z zapisanym `dice2 = "path"`. To świadoma zmiana zachowania wspólnego czytnika. Selektory tych typów się nie zmieniają.

**Poza zakresem:** Renown w jakiejkolwiek formie, także Honor; Cnoty Łowcy (#1540/#1541, osobny etap po scaleniu #1541); Other Trait i jego `roll` (§3.4); aliasy Conviction/Instinct (831-B); gałąź `label === "custom"` na PC (§6); resolver cech; premie; trudność, koszt, warunki; kosmetyka „(0) + …” przy pustym pierwszym polu; dane paczek; migracje; wiersz mocy na arkuszu PC.

### 5.2 Kryteria akceptacji
- **AC-1:** lista dice1 dla `combination` zawiera `path`, `conscience` (Conscience i Conviction), `selfcontrol` (Self-Control i Instinct), `courage` w trzech kontekstach: Item na PC, Item na legacy, Item bez aktora.
- **AC-2:** dla rzutowalnej Combination uporządkowana lista opcji dice2 (wartość, etykieta i grupa, łącznie z pustą opcją) jest w pełni zgodna z listą dice2 Discipline Power na tym samym aktorze i przy tej samej edycji Atrybutów. Obejmuje to dziewięć Atrybutów właściwych dla wybranej edycji (20th: m.in. Appearance i Perception; 5th: m.in. Composure i Resolve), Path oraz istniejące wpisy Cnót. Dotyczy PC, legacy i samodzielnego Itemu bez aktora.
- **AC-3:** zawartość obu list dla `disciplinepower`, `power`, `edgepower`, `othertraits`, `gift`, `charm` jest identyczna jak na fc15340 (bez dodanych i usuniętych pozycji, ta sama kolejność).
- **AC-4:** na PC, `combination` i `disciplinepower`, Manipulation 3 + Path 7 w dice2 = 10 kości, karta czatu „<etykieta Path> (7)”, tak samo jak dice1 = Path na PC.
- **AC-5:** na legacy dice2 = Path nadal daje 10 kości i tę samą nazwę co na fc15340.
- **AC-6:** dice1 = Path na PC i legacy bez zmian (7 kości).
- **AC-7:** Cnoty w dice1 i dice2 na PC i legacy bez zmian (Manipulation 3 + Self-Control 4 = 7).
- **AC-8:** PC bez Itemu Path z dice2 = Path nie rzuca wyjątku. Wartość 0, a zachowanie dialogu takie jak przy brakującej Zalecie na fc15340.
- **AC-9:** Foundry 14.371: (a) edycja samodzielnego Itemu Combination w kompendium świata pokazuje Path i Cnoty w obu polach i zapisuje wybór; (b) ten Item upuszczony na PC rzuca Manipulation + Path z poprawną pulą po F5; (c) to samo na legacy Vampire.
- **AC-10:** `npm test` = 448 + nowe, bez czerwonych.

### 5.3 Testy regresji
- **T-A1 (AC-1, AC-2), Node:** dla edycji Atrybutów 20th i 5th, w trzech kontekstach (Item na PC, Item na legacy, samodzielny Item bez aktora), dla dice1 i dice2: porównanie pełnych, uporządkowanych tablic opcji Combination z Discipline Power. Porównywane są wartość, etykieta, grupa i kolejność, łącznie z pustą opcją i z powtórzonymi wartościami o różnych etykietach (Conscience/Conviction, Self-Control/Instinct). Rozstrzyga kontekst bez aktora, bo na PC dynamiczne dopisywanie Zalet może maskować brak w dice1. **Pada na fc15340** (dice2: 51 zamiast 66 pozycji; dice1 bez aktora i na legacy: 11 zamiast 17).
- **T-A2 (AC-3), Node:** zrzut list dla pozostałych typów na fc15340 jako wzorzec (snapshot), porównanie pozycji (wartość, etykieta, grupa, kolejność), a nie samych zbiorów kluczy.
- **T-A3 (AC-4), Node:** PC, `combination` i `disciplinepower`, Manipulation 3 w dice1 i Path 7 w dice2, przez produkcyjne `DialogPower.getData()` → `_rollPower()` → `DiceRoller`. Asercje na karcie czatu utworzonej w teście (`ChatMessage.create` w atrapie): (a) wiadomość ma dokładnie 10 obiektów rzutu `1d10`, a liczba rzuconych kości wynosi 10; (b) dane karty przekazane do `templates/dialogs/roll-template.hbs` mają w `data.title` etykietę Path/Road z wartością, np. `QA Road (7)`, w dwóch wariantach etykiety PC: klucz lokalizacji i tekst wpisany przez MG. Kontrola: dice2 = sama Path daje 7 kości i tę samą etykietę. **Pada na fc15340** (dziś 3 kości i tytuł `… + undefined (0)`; sama Path daje 0).
- **T-A4 (AC-5..AC-8), Node:** legacy dice2 = Path; dice1 = Path (PC i legacy); Cnoty w obu polach; PC bez Itemu Path. Wszystkie przechodzą przed zmianą i po niej.
- **T-A5 (AC-9), Foundry:** ręcznie; wynik w raporcie z wersją serwowanych plików.

## 6. Kolejne etapy (osobno, bez kontraktu)

- **831-B, aliasy Cnót.** Wartość `conscience` ma etykietę Conviction, a `selfcontrol` etykietę Instinct. Na PC z Itemem `id: "conviction"` (Demon) lista dice1 ma obok statycznego „Conviction” (`conscience`) drugą pozycję doklejoną przez `useroll` (`conviction`). Do sprawdzenia: która pozycja daje poprawną pulę.
- **831-C, Renown.** (a) Honor jako samodzielny składnik puli Giftu (Firm Stance; najpierw weryfikacja W20 Changing Ways s. 153 w źródle pierwotnym, odczyt wartości stałej przy `useroll=false` i `roll=0` z paczki, PC i legacy `system.renown`). (b) Glory jako premia do puli (Trick Shot) w ramach #1446. Wymaga potwierdzenia zakresu przez Mandora.
- **Cnoty Łowców:** osobny etap po scaleniu PR #1541 (decyzja Mandora 2026-12-13).
- **831-D, resolver cech.** Jedno rozwiązywanie klucza dla PC i legacy, po 831-A i #1541.
- **Gałąź `custom` dla Path na PC.** Próba v2: etykieta PC wpisana wprost w `system.label` (np. „QA Road”) już się wyświetla, bo `localize` zwraca tekst bez zmian. Martwa jest tylko gałąź `system.label === "custom"`, która czyta `advantages.path.custom` z poziomu mapy (`AdvantageDataModel` nie ma takiego pola). Poza 831-A.
- **Poza #831:** `roll` dla Zalet z `useroll=false` w Other Trait (§3.4); Hekau PC (wkład Zdolności nadpisywany, wg `raport.md`); trudność, koszt i warunki mocy.

## 7. Ograniczenia
- Wyniki z Node, nie z Foundry. Foundry dla 831-A: NOT RUN.
- Firm Stance: źródło pierwotne nieprzeczytane (§3.1).
- Odczyt W20 Core to wyszukiwanie w tekście, a nie lektura całości.
- Raportów Codexa nie uruchamiałem ponownie ich skryptami. Liczby z §0 sprawdziłem własną próbą (§8).

## 8. Próba v2 (Moros, Node, fc15340)
Plik `831-A-probe-v2.test.mjs` obok tego kontraktu (uruchomienie z katalogu `tests/` czystego fc15340), wynik `831-A-probe-v2-output-fc15340.txt`. Wyniki:
- Dice2 Combination vs Discipline Power: 51 vs 66 w 20th i 5th, bez aktora, na PC i na legacy. Combination jest uporządkowanym podciągiem Discipline. Brakuje: strength, dexterity, stamina, charisma, manipulation, appearance, perception, intelligence, wits (20th) albo composure i resolve w miejsce appearance i perception (5th), dalej path oraz 5 wpisów Cnót.
- Dice1: bez aktora i na legacy 11 vs 17 (brak path i 5 wpisów Cnót). Na PC Combination ma 4 pozycje doklejone z `useroll` w innym miejscu listy, więc listy różnią się kolejnością, a nie tylko brakami.
- Karta czatu, Combination, Path 7, Manipulation 3: PC dice1 = Path daje 10 kości i tytuł „QA Road (7) + … (3)”; PC dice2 = Path daje 3 kości i tytuł „… (3) + undefined (0)”; PC sama Path w dice2 daje 0 kości. Legacy we wszystkich wariantach daje 10 albo 7 kości z nazwą Road.
