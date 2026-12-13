# #831: niezależna recenzja analizy i kontrakt etapu 831-A

Moros, 2026-12-13. Bez zmian w kodzie systemu, nic nie poszło do upstreamu.
**Baza: upstream `JohanFalt/Foundry_WoD20` main `fc15340ee24fddd1102cb1d3bc05df201f0b801c` (7.6.0).** Sprawdzone `git fetch` 2026-12-13 ok. 15:30 UTC: main nadal na fc15340. PR #1541 (#1540) nie jest scalony i nie wchodzi do bazy.
Próba Node: `issue-831/probe-831.test.mjs` (sha256 `7c9b1e569d1ac444504418ef141efcc35a5af079ddcb1596f5a774208596483a`), wynik: `issue-831/probe-831-output-fc15340.txt`. Node 22.23.5 z atrapami Foundry z `tests/helpers`, nie Foundry.
Podręcznik: W20 Core Rulebook (PDF z Maca „air”, odczyt tekstu `pdftotext`; strona drukowana = PDF − 2, sprawdzone na stopce strony 183).

## 0. Werdykt dla obu raportów Codexa

**Brak werdyktu: oba raporty są niedostępne.** Ani raportu Implementatora (macierz selektorów, 1738 rzutów), ani raportu Recenzenta (`diagnosis-831/analiza-mechaniki.md`) nie ma w plikach projektu, na żadnej z 15 gałęzi forka ani w folderze WoDv20. Poniższe ustalenia są niezależne. Porównanie z raportami polega na zestawieniu §1–§3 z ich wnioskami. Rozbieżność w którymkolwiek punkcie oznacza, że jedna ze stron się myli i trzeba to rozstrzygnąć próbą przed implementacją.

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
**Nie znalazłem Firm Stance w W20 Core Rulebook.** Brak w tekście całego PDF-u (556 stron, wyszukiwanie „firm stance”, a osobno „firm” i „stance”). Brak też w paczkach systemu 7.6.0 (wszystkie `packs/*`). Źródło tego Daru jest dla mnie nieznane (UNKNOWN). Możliwe, że pochodzi z dodatku, którego nie ma w folderze WoDv20. Bez źródła nie rozstrzygam, czy używa Renown jako puli.

### 3.2 Jak W20 Core używa Renown (VERIFIED odczytem PDF)
| Miejsce | Użycie | Klasa |
|---|---|---|
| s. 183, Trick Shot (Glass Walker, Level One) | gracz „adds his character's permanent Glory rating to his dice pool” | **premia do istniejącej puli** |
| s. 183, Fu Xi's Honor (Level Two) | za 1 Rage +1 kość do Atrybutów fizycznych za każdy punkt stałego Honor | **premia do Atrybutów (pula pośrednio), koszt Rage** |
| s. 279, konwersacja | Charisma + Empathy, „difficulty equal to the target's Glory Renown” | **trudność** |
| s. 142, 250 (wg Mandora) | wartości stałe i tymczasowe Renown, ranga | dane, nie pula |
| s. 277, 282, 373-377 | zyski i straty tymczasowego Renown, Bany totemów | **zmiana zasobu**, nie rzut |

Wyszukiwanie wzorców „roll Glory/Honor/Wisdom”, „X + Glory”, „Glory + X”, „Renown roll” nie zwróciło żadnej puli, w której Renown byłby samodzielnym składnikiem (INFERRED: tekst z dwukolumnowego PDF-u, wzorce mogły przeoczyć sformułowania nietypowe).

### 3.3 Rozstrzygnięcie
**Honor, Glory i Wisdom nie powinny trafić do 831-A jako samodzielne składniki pul.** W W20 Core pełnią rolę premii do istniejącej puli, trudności, kosztu albo warunku, a nie składnika „Atrybut + X”. Właściwe miejsce to etap premii (#1446: kości równe wartości cechy), a nie lista dice1/dice2.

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

## 5. Kontrakt implementacyjny 831-A (ZAMKNIĘTY)

### 5.1 Zakres
1. `power-roll.js`: `wod.types.combination` dostaje w dice1 i dice2 te same opcje Path i Cnót co `wod.types.disciplinepower`, niezależnie od aktora (PC, legacy, bez aktora).
2. `dialog-power.js`: `dice2 == "path"` na PC czyta Path tak jak `_handleDice1PathPC` (wartość `system.roll`, etykieta `system.label`). Legacy bez zmian.

**Poza zakresem:** Renown w jakiejkolwiek formie; Cnoty Łowcy (#1540/#1541); Other Trait i jego `roll` (§3.4); aliasy Conviction/Instinct (§6, 831-B); resolver cech; premie; trudność, koszt, warunki; zmiany danych paczek; migracje.

### 5.2 Kryteria akceptacji
- **AC-1:** lista dice1 dla `combination` zawiera `path`, `conscience` (Conscience i Conviction), `selfcontrol` (Self-Control i Instinct), `courage` w trzech kontekstach: Item na PC, Item na legacy, Item bez aktora.
- **AC-2:** to samo dla dice2 we wszystkich trzech kontekstach.
- **AC-3:** zawartość obu list dla `disciplinepower`, `power`, `edgepower`, `othertraits`, `gift`, `charm` jest identyczna jak na fc15340 (bez dodanych i usuniętych pozycji, ta sama kolejność).
- **AC-4:** na PC, `combination` i `disciplinepower`, Manipulation 3 + Path 7 w dice2 = 10 kości, karta czatu „<etykieta Path> (7)”, tak samo jak dice1 = Path na PC.
- **AC-5:** na legacy dice2 = Path nadal daje 10 kości i tę samą nazwę co na fc15340.
- **AC-6:** dice1 = Path na PC i legacy bez zmian (7 kości).
- **AC-7:** Cnoty w dice1 i dice2 na PC i legacy bez zmian (Manipulation 3 + Self-Control 4 = 7).
- **AC-8:** PC bez Itemu Path z dice2 = Path nie rzuca wyjątku. Wartość 0, a zachowanie dialogu takie jak przy brakującej Zalecie na fc15340.
- **AC-9:** Foundry 14.371: (a) edycja samodzielnego Itemu Combination w kompendium świata pokazuje Path i Cnoty w obu polach i zapisuje wybór; (b) ten Item upuszczony na PC rzuca Manipulation + Path z poprawną pulą po F5; (c) to samo na legacy Vampire.
- **AC-10:** `npm test` = 448 + nowe, bez czerwonych.

### 5.3 Testy regresji
- **T-A1 (AC-1, AC-2), Node:** macierz typ × kontekst × pole dla `combination`. **Pada na fc15340.**
- **T-A2 (AC-3), Node:** zrzut list dla pozostałych typów na fc15340 jako wzorzec (snapshot), porównanie po zmianie.
- **T-A3 (AC-4), Node:** `DialogPower` PC, `combination` i `disciplinepower`, dice2 = Path → 10 rzuconych kości, `abilityName` = etykieta Path. **Pada na fc15340 (dziś 3).**
- **T-A4 (AC-5..AC-8), Node:** legacy dice2 = Path, dice1 = Path (PC i legacy), Cnoty w obu polach, PC bez Itemu Path. Wszystkie przechodzą przed zmianą i po niej.
- **T-A5 (AC-9), Foundry:** ręcznie; wynik w raporcie z wersją serwowanych plików.

## 6. Kolejne etapy (osobno, bez kontraktu)

- **831-B, aliasy Cnót.** Lista daje wartość `conscience` z etykietą Conviction i `selfcontrol` z etykietą Instinct. Na PC Demon (i każdym PC z Itemem `id: "conviction"`) wybór „Conviction” z listy statycznej szuka `conscience`, a obok pojawia się druga pozycja „Conviction” doklejona z `useroll` z wartością `conviction`. Do sprawdzenia w Node: która pozycja daje poprawną pulę na PC wampira na Ścieżce Oświecenia i na PC Demona.
- **831-C, Renown jako premia do puli.** Np. Trick Shot: „+ stały Glory”. Należy do #1446 (`advantage_dice_buff` z wartością równą cesze), nie do list.
- **831-D, resolver cech.** Jedno rozwiązywanie klucza cechy dla PC i legacy, które zastępuje rozgałęzienia `dialog-power`, `dialog-trait`, `dialog-generalroll`. Po 831-A i #1541, z testami charakteryzującymi.
- **Otwarte, poza 831-A:** Path z etykietą `custom` na PC. `_handleDice1PathPC` czyta wtedy `advantages.path.custom` z poziomu mapy, a `AdvantageDataModel` nie ma pola `custom` (odczyt kodu). Nazwa własnej Ścieżki na PC prawdopodobnie się nie wyświetla w dice1 ani w dice2. Do sprawdzenia przed decyzją o zakresie.
- **Poza #831:** `roll` dla Zalet z `useroll=false` w Other Trait (Renown, §3.4) jako osobne zgłoszenie; trudność, koszt i warunki mocy.

## 7. Ograniczenia
- Wyniki z Node, nie z Foundry. Foundry dla 831-A: NOT RUN.
- Firm Stance: źródło nieznane.
- Odczyt W20 to wyszukiwanie w tekście, a nie lektura całości. Przy dwóch kolumnach wzorce mogą przeoczyć część zdań.
- Raporty Codexa: niedostępne (§0).
