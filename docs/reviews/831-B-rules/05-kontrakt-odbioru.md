# 05. Propozycja kontraktu odbioru 831-B (wariant M1)

Status: **PROPOZYCJA** do recenzji krzyżowej i decyzji D-1. Baza implementacji: `3d598d9` z 831-A (`686a18a`) albo upstream main po scaleniu PR #1542 (D-6).

## 1. Zakres

**W zakresie:**
1. `module/scripts/select/power-roll.js`: w trzech blokach statycznych Cnót (dice1 Other Trait z `hasvirtue`; dice1 i dice2 rodziny Discipline Power, po 831-A także Combination) zastąpić pary `conscience`/`selfcontrol` jedną pozycją na miejsce z etykietą łączną. `courage` bez zmian. Kolejność: Conscience/Conviction, Self-Control/Instinct, Courage.
2. Testy Node dla list i puli.

**Poza zakresem:** zmiana wartości zapisów i migracje; nowy resolver; `dialog-power.js` (rozstrzyganie puli zostaje); doklejanie Zalet PC (`useroll`, l. 170-188) i lista Zalet PC w Other Trait (l. 94-99); Demon K-1..K-3; Conviction Łowcy i `roll` dla `useroll=false`; wyjątki typu Eye of Unforgiving Heaven (M3); szał i Instinct (`dialog-checkfrenzy`, ikona); limit puli krwi i limit Drogi dla Cnót; tytuł karty przy brakującej cesze (chyba że D-4 = tak); arkusze aktorów, paczki, `lang/*.json` (chyba że D-3 = nowe klucze).

## 2. Kryteria akceptacji

- **AC-1:** w każdym z trzech bloków statycznych lista zawiera dokładnie jedną pozycję `conscience` z etykietą `localize(virtue.conscience) + " / " + localize(virtue.conviction)` i jedną `selfcontrol` z etykietą `localize(virtue.selfcontrol) + " / " + localize(virtue.instinct)`, w grupie `virtue.headline`, plus `courage` bez zmian.
- **AC-2:** pozostałe pozycje list (wartości, etykiety, grupy, kolejność) są identyczne jak na bazie, dla `disciplinepower`, `power`, `combination`, `othertraits`, `edgepower`, `gift`, `charm`, `artpower`, `relic`, w kontekstach: bez aktora, PC, legacy; edycje 20th i 5th.
- **AC-3:** listy dice1 i dice2 Combination są nadal identyczne z listami Discipline Power w tym samym kontekście (warunek 831-A AC-2 zachowany).
- **AC-4:** pozycje doklejane na PC nie zmieniają się: Demon PC nadal ma w dice1 `conviction` (etykieta właściciela), a Other Trait na PC nadal zaczyna się od widocznych Zalet aktora.
- **AC-5:** pule i tytuły kart czatu dla zapisanych wartości `conscience`, `selfcontrol`, `courage`, `conviction`, `instinct` są identyczne jak na bazie dla wszystkich 8 aktorów z macierzy §3 (zrzut `probe-output-3d598d9.txt`).
- **AC-6:** zmiana Drogi (etykieta miejsca: Humanity → Conviction/Instinct i z powrotem, PC i legacy) zmienia nazwę i wartość na karcie przy kolejnym rzucie bez edycji mocy.
- **AC-7:** zachowanie Demona i Łowcy w puli się nie zmienia (brak pogorszenia; K-1..K-4 udokumentowane, nienaprawiane).
- **AC-8:** brak nowych kluczy w `lang/*.json` (przy D-3 = złożenie), etykieta łączna działa przy innym języku (atrapa `localize` zwracająca tłumaczenie).
- **AC-9:** Foundry 14.371: scenariusze F-1..F-5 (§5) PASS.
- **AC-10:** `npm test` = liczba na bazie + nowe, bez czerwonych.

## 3. Macierz scenariuszy (Node)

Aktorzy (jak w `probe-831B.test.mjs`): A1 PC wampir Humanity (Consc 4, SC 3, Cour 2); A2 PC wampir Ścieżka (Conviction 2 w `conscience`, Instinct 5 w `selfcontrol`); A3 PC Demon (Consc 2, `conviction` 4, Cour 3); A4 PC Hunter (`conviction` perm 6, roll 0, `useroll=false`); A5–A8 odpowiedniki legacy (Vampire Humanity, Vampire Ścieżka, Demon z Conviction w `selfcontrol`, Hunter). Kontekst A0: Item bez aktora.

| ID | Kontekst | Typ mocy | Pole | Oczekiwane po M1 | Na bazie |
|---|---|---|---|---|---|
| S-1 | A0 | disciplinepower, combination | dice1, dice2 | 3 pozycje Cnót, etykiety łączne | 5 pozycji, duplikaty |
| S-2 | A1, A2, A5, A6 | disciplinepower | dice1, dice2 | jak S-1 | jak S-1 na bazie |
| S-3 | A3 | disciplinepower, combination | dice1 | 3 pozycje + doklejone `conviction` | 5 + `conviction` |
| S-4 | A1..A8 | othertraits | dice1 | blok statyczny 3 pozycje; Zalety PC bez zmian | 5 pozycji |
| S-5 | A1 | disciplinepower | Manip + `selfcontrol` | 6 kości, „… + Self-Control (3)” | to samo |
| S-6 | A2 | j.w. | Manip + `selfcontrol` | 8, „… + Instinct (5)” | to samo |
| S-7 | A2 | j.w. | sama `conscience` | 2, „Conviction (2)” | to samo |
| S-8 | A5/A6 | j.w. | jak S-5..S-7 | 6/8/2 | to samo |
| S-9 | A3 | j.w. | Manip + `selfcontrol` | 3, tytuł bez składnika (stan bazy) | to samo |
| S-10 | A7 | j.w. | Manip + `selfcontrol` | 7, „… + Conviction (4)” (K-2, stan bazy) | to samo |
| S-11 | A4 | j.w. | Manip + `conviction` | 3, „… + Conviction (0)” (stan bazy) | to samo |
| S-12 | A1 → A2 | j.w. | ta sama moc, zmiana etykiet i wartości | 6 → 8, nazwa Self-Control → Instinct | to samo |

## 4. Testy

### 4.1 Pozytywne
- **T-1 (AC-1, S-1, S-2):** dla każdego bloku i obu edycji: dokładnie jedna pozycja `conscience` i jedna `selfcontrol` z etykietą łączną, kolejność `conscience`, `selfcontrol`, `courage`. **Pada na bazie** (dwie pozycje na wartość).
- **T-2 (AC-6, S-12):** ta sama moc, aktor PC i legacy, zmiana etykiet miejsc i wartości; nazwa i liczba kości na karcie idą za właścicielem.
- **T-3 (AC-8):** atrapa `localize` z tłumaczeniem (np. de z `lang/de.json`): etykieta „Gewissen / Überzeugung”.

### 4.2 Negatywne
- **T-4:** żadna lista nie zawiera pozycji o wartości `conviction` ani `instinct` z bloku statycznego (doklejone `conviction` u Demona PC dozwolone, AC-4).
- **T-5:** żadna lista nie zawiera dwóch pozycji o tej samej wartości w grupie Cnót (bez aktora i legacy). Na PC w Other Trait dozwolone powtórzenie między grupą Zalet a grupą Cnót (stan bazy, D-2).
- **T-6:** wartości `conviction`/`instinct` zapisane w mocy (np. przez makro) na wampirze dają 0 i nie rzucają wyjątku (stan bazy).

### 4.3 Regresja PC i legacy
- **T-7 (AC-2, AC-3):** zrzut list na bazie jako wzorzec; po zmianie porównanie pozycja po pozycji z wyłączeniem tylko pozycji Cnót z T-1. Typy i konteksty z AC-2.
- **T-8 (AC-5, AC-7):** pełna macierz pul i tytułów (8 aktorów × 5 wartości × 2 warianty) porównana z `probe-output-3d598d9.txt`. Przez produkcyjne `DialogPower.getData()` → `_rollPower()`.
- **T-9:** testy 831-A (`combination-roll-traits.test.mjs`) przechodzą bez zmian albo ze świadomą zmianą tylko list Cnót.

## 5. Scenariusze Foundry (14.371)

- **F-1 (bazowy, przed zmianą):** w kompendium świata moc Discipline Power, dice2 = „Instinct”, zapisać, zamknąć, otworzyć. Zanotować, co pokazuje select (oczekuję „Instinct” przy każdym wyborze w parze albo zawsze pierwszej pozycji). Rozstrzyga HYPOTHESIS z 03 §3.4.
- **F-2:** po zmianie: ta sama moc pokazuje „Self-Control / Instinct”; zapisane `system.dice2` = `selfcontrol` (podgląd danych).
- **F-3:** moc z F-2 upuszczona na PC wampira na Humanity (Manipulation 3, Self-Control 3): 6 kości, karta „… + Self-Control (3)”. Zmiana Cnoty na Instinct 5 w arkuszu Zalety: 8 kości, „… + Instinct (5)”, także po F5.
- **F-4:** to samo na legacy Vampire (wybór w ustawieniach arkusza).
- **F-5:** istniejąca moc z bazy z `dice1 = conscience` (zapisana przed zmianą) po aktualizacji systemu rzuca tak samo jak przed (bez migracji, bez zapisów przy otwarciu).
- Kandydaci do harnessu `wod20-qa`: F-3, F-4, F-5 (rzuty, F5, brak zapisów). F-1, F-2 to UI.

## 6. Przykłady mutacji (testy mają je wykryć)

| ID | Mutacja | Wykrywa |
|---|---|---|
| MU-1 | przywrócić jedną z pozycji duplikatu (np. „Conviction” z wartością `conscience`) | T-1, T-5 |
| MU-2 | zmienić wartość pozycji łącznej na `conviction` | T-4, T-8 (pule 0 na wampirze) |
| MU-3 | zamienić kolejność `selfcontrol` i `conscience` | T-1, T-7 |
| MU-4 | zmienić tylko jeden z trzech bloków (np. dice2) | T-1 w pętli po blokach |
| MU-5 | usunąć `courage` | T-1, T-7 |
| MU-6 | etykieta łączna z kluczem zamiast tłumaczenia (bez `localize`) | T-3 |
| MU-7 | doklejanie Zalet PC pomija `conviction`, bo `conscience` „już jest” (porównanie po etykiecie) | AC-4, T-8 (A3) |
| MU-8 | „przy okazji” zmiana `dialog-power.js` tak, by `selfcontrol` szukało etykiety właściciela zamiast klucza | T-8 (A2, A6, A7) |

## 7. Decyzje

| ID | Pytanie | Rekomendacja Morosa | Kto |
|---|---|---|---|
| **D-1** | Czy 831-B = M1 (miejsce + etykiety łączne), bez resolvera i migracji? | Tak | Mandor |
| D-2 | Etykiety właściciela, gdy Item ma aktora (M1b), i usunięcie powtórzeń w Other Trait na PC? | Nie w 831-B | Mandor |
| D-3 | Etykieta łączna przez złożenie istniejących kluczy czy nowe klucze lokalizacji? | Złożenie | Mandor; Johan, jeśli woli klucze |
| D-4 | Brakująca cecha (PC Demon + `selfcontrol`): zostawić znikanie składnika z tytułu, pokazać „X (0)”, czy ostrzeżenie? | Osobno, poza M1 | Mandor |
| D-5 | Czy modelować warunek „tylko konkretna Cnota” (M3, Eye of Unforgiving Heaven)? | Nie teraz; ewentualnie osobne zgłoszenie | Mandor, potem Johan |
| D-6 | Baza implementacji: przed czy po scaleniu PR #1542? | Po scaleniu (te same bloki w Combination) | Mandor |
| D-7 | Demon K-1..K-3 i Conviction Łowcy (`roll` = 0) jako osobne zgłoszenia po pomiarze w Foundry? | Tak, Hunter razem z rodziną #1540/#1543 | Mandor (zgłoszenie u Johana) |
| D-8 | Czy duplikaty były świadomym wyborem autora systemu (np. dla czytelności w opisach dodatków)? | Zapytać przy PR-ze | Johan |

## 8. Ograniczenia
- Reguły Demon: The Fallen i Hunter: The Reckoning: UNKNOWN (brak podręczników w folderze).
- Zachowanie `selectOptions` w Foundry przy powtórzonych wartościach: HYPOTHESIS do F-1.
- Wyniki kodu: Node z atrapami; Foundry NOT RUN.
- Lista wyjątków z 01 §5 pochodzi z przeszukania tekstu PDF, nie z lektury całości podręczników.
