# 831-C1: Renown jako bezpośrednia pula. Analiza mechaniki i kryteria akceptacji

Moros, 2026-12-13. Kod systemu nie był zmieniany. Raport jest przeznaczony do niezależnej recenzji przez Codexa.
**Baza kodu:** upstream `JohanFalt/Foundry_WoD20` main `fc15340ee24fddd1102cb1d3bc05df201f0b801c` (7.6.0).
**Powiązane:**
- kontrakt 831-A v2: fork `docs/831-analysis` @ `5f72860`;
- materiały Codexa: `docs/831-evidence` @ `76337e7`;
- PR #1541 (Cnoty Łowcy PC, niescalony).

> **Aktualizacja 2026-12-13:** §2.4 (mechanizm PC przez #1541) wycofany na rzecz odczytu w chwili rzutu. Zob. `831-C1-renown-review-codex.md` (P-1..P-4).

## 0. Werdykt
1. **Do rzutu wchodzi permanent Renown, nigdy temporary.**
2. **Glory, Honor i Wisdom, a także kategorie Changing Breeds, można traktować jednolicie jako „kategorię Renown”.** Rank do tej grupy nie należy.
3. **Typy mocy:** Gift w polu dice1, a w Other Trait poprawna wartość na PC i nowe pozycje na legacy Werewolf i Changing Breed. Pozostałe typy mocy nie wchodzą do 831-C1.
4. **Odrębnego mechanizmu wymagają:** Rank, premie z Renown (#1446), trudność równa Renown celu, warunki użycia i rozliczanie temporary Renown.

## 1. Źródła i ich status
| Źródło | Co mówi | Status |
|---|---|---|
| **W20: Changing Ways**, Firm Stance | Philodox, Rank 2, koszt 1 Willpower. Rzut samym **Honor**; sukcesy odejmuje się od sukcesów rzutu społecznego przeciw Philodoxowi. Dar nie działa przeciw Garou z wyższym Honor. | **Źródło pierwotne niedostępne.** Podręcznika nie ma w folderze WoDv20 na Macu „air”, a w udostępnionej mi części dysku też go nie ma. Treść znam z [wyrmfoe.com/2650/firm-stance](https://www.wyrmfoe.com/2650/firm-stance/) (bez numeru strony i bez trudności) i z `analiza-mechaniki.md` (s. 153). Status INFERRED (dwa źródła wtórne, zgodne). |
| W20 Core, s. 245 (PDF 247) | temporary Renown „have no mechanical impact” do zebrania 10 punktów w kategorii, które zamieniają się na kropkę permanent | VERIFIED, odczyt PDF |
| W20 Core, s. 142 (PDF 144) | kropki = permanent Renown rating; kwadraty = pula temporary Renown | VERIFIED |
| W20 Core, s. 250 (PDF 252) | zyski i utrata permanent Renown, progi Rank | VERIFIED |
| W20 Core, s. 183 (PDF 185) | Trick Shot: „adds his character's permanent Glory rating to his dice pool”; Fu Xi's Honor: za 1 Rage +1 kość do Atrybutów fizycznych na każdy punkt permanent Honor | VERIFIED |
| W20 Core, s. 277 i 282 | wyzwania dają i odbierają temporary Glory/Wisdom (zasób, nie rzut) | VERIFIED |
| Raport Recenzenta Codexa | Shining Sigils (White Howlers, s. 65): Rank = budżet kości na scenę; Enemy Ways (Changing Breeds, s. 99): Wisdom × 20 jardów zasięgu | INFERRED (nieczytane przeze mnie) |

W W20 Core nie znalazłem żadnej puli złożonej z samego Renown ani z „Atrybut + Renown” (wyszukiwanie wzorców w tekście, z ograniczeniem do dwukolumnowego PDF-u).

## 2. Rozstrzygnięcia

### 2.1 Permanent czy temporary
**Permanent.**
- Według s. 245 temporary Renown nie ma skutku mechanicznego. To licznik postępu do następnej kropki.
- Wszystkie potwierdzone użycia mechaniczne mówią wprost „permanent” (Trick Shot, Fu Xi's Honor).
- Firm Stance mówi „Honor” bez przymiotnika. Zgodnie z s. 245 może to oznaczać tylko rating, czyli permanent.

Skutek dla systemu: ustawienie świata `rollSettings` i flagi `usetemporary` / `usebothrolls` **nie mają** wpływu na wartość Renown w rzucie.

### 2.2 Jednolitość kategorii
Wszystkie kategorie Renown w paczce `splats` fc15340 mają identyczną konfigurację:
- `group: "renown"`, `useroll: false`, `roll: 0`, `usepermanent: true`, `usetemporary: true`, `highertemporary: true`;
- kategorie: glory, honor, wisdom, ferocity, cunning, infamy, obligation, chie, toku, kagayaki, humor, succor, valor, harmony, innovation, obedience;
- odczyt przez classic-level z kopii paczki.

Reguła s. 245 obejmuje każdą kategorię. Jednolita reguła brzmi więc: **wartość = permanent danej kategorii**.

Wyjątek stanowi **Rank** (`group: "renown"`, `usetemporary: false`). Rank nie jest kategorią Renown, tylko stopniem. Służy jako warunek (minimalny Rank Daru), budżet (Shining Sigils) albo wejście do frenzy (`dialog-checkfrenzy.js`). Rank nie wchodzi do 831-C1.

### 2.3 Typy mocy i konteksty
| Miejsce | Decyzja | Uzasadnienie |
|---|---|---|
| **Gift, dice1** | **TAK** | Firm Stance: Honor jako cała pula. |
| Gift, dice2 | nie | Brak przykładu „Atrybut + Renown” jako puli. Trick Shot to premia (#1446). |
| **Other Trait, PC** | **TAK, tylko wartość** | Lista już zawiera kategorie Renown (`power-roll.js:94-99`), ale rzut daje 0 (VERIFIED, Node, v1). |
| **Other Trait, legacy Werewolf / Changing Breed** | **TAK, lista i wartość** | `system.renown.{glory,honor,wisdom}` istnieje tylko w szablonie `werewolf`, czyli u typów Werewolf i Changing Breed. Dziś lista tego nie oferuje. |
| Rite, Spirit Charm, Combination, Discipline, generic Power, pozostałe | nie | Brak przykładu w źródłach. Spirit Charm ma zamkniętą listę (Rage, Gnosis, Willpower). |
| Legacy Mortal (Kinfolk) | nie | Szablon nie ma `renown`. |

**Klucze i etykiety:**
- Statyczna lista Gift dla Itemu bez aktora i dla legacy zawiera `glory`, `honor`, `wisdom` z etykietami `wod.advantages.*`.
- Na legacy dialog pokazuje nazwę kategorii właściwą dla rasy (`GetShifterRenownName`, np. Black Spiral Dancer: honor = Infamy). Zapisany klucz zostaje bez zmian.
- Na PC kategorie Changing Breeds mają własne klucze (np. Rokea: valor/harmony/innovation). Lista Gift dice1 na PC dopisuje osadzone Advantages z `group === "renown"` i `id !== "rank"`, których klucza jeszcze nie ma na liście. To analogia do istniejącego dopisywania `useroll`.

### 2.4 Mechanizm odczytu i brak zapisów
- **PC, rekomendacja:** rozszerzyć mechanizm #1541 (pochodne `roll` na żywym Itemie w `prepareDerivedData` i kopia do mapy aktora, bez zapisu do bazy) o predykat „`group === "renown"` i `id !== "rank"`” z wartością `roll = permanent`. Istniejące czytniki `system.roll` w `DialogPower` i `DialogRoll` zadziałają wtedy bez nowych gałęzi.
  - Koszt: 831-C1 zależy od scalenia PR #1541.
  - Ustawienia `useroll` nie wolno zmieniać, bo włączyłoby ono regułę `rollSettings` dla permanent i temporary (`wod-item-base.js:296-315`) i dawało min(permanent, temporary), sprzeczne z §2.1.
- **Legacy:** nowa gałąź odczytu w `DialogPower` (dice1) i `DialogRoll` / Other Trait (dice1): dla `key ∈ {glory, honor, wisdom}` i `actor.system.renown?.[key]` wartość to `permanent`, a nazwa to etykieta kategorii dla rasy.
- **Zapisy:** żadnych zapisów Actor/Item wynikających z odczytu (przygotowanie danych, otwarcie karty, rzut). Utworzenie ChatMessage jest częścią rzutu i się nie liczy.

## 3. Bezpośrednia pula a pozostałe użycia (poza 831-C1)
| Użycie | Przykład | Miejsce |
|---|---|---|
| **Bezpośrednia pula** | Firm Stance (Honor) | **831-C1** |
| Premia równa Renown do istniejącej puli | Trick Shot (+ permanent Glory) | #1446 (`advantage_dice_buff` o wartości cechy) |
| Premia za koszt | Fu Xi's Honor (+1 kość na punkt Honor do Atrybutów fizycznych, za Rage) | #1446 i koszt (brak mechanizmu) |
| Trudność z Renown celu | W20 s. 277 (Glory celu); Firm Stance „nie działa przeciw wyższemu Honor” | poza #831, ręcznie przez MG |
| Budżet z Rank | Shining Sigils (wg Recenzenta) | osobny mechanizm, poza #831 |
| Zasięg z Renown | Enemy Ways (Wisdom × 20 jardów, wg Recenzenta) | opis mocy, poza #831 |
| Zmiana zasobu | nagrody i kary temporary Renown, Rite of Accomplishment | poza #831 |

## 4. Kryteria akceptacji 831-C1
Oznaczenia: (N) Node, (F) Foundry 14.371.

- **AC-R1 (N):** lista dice1 Gift zawiera w kolejności `glory`, `honor`, `wisdom` z etykietami `wod.advantages.*` w trzech kontekstach: Item bez aktora, PC, legacy Werewolf. Pozostała część listy i cała lista dice2 są identyczne z fc15340 (skrót jak w T-A2 kontraktu 831-A).
- **AC-R2 (N):** na PC Changing Breed (np. Rokea) lista dice1 Gift dopisuje kategorie z `group: "renown"` (valor, harmony, innovation), bez `rank` i bez duplikatów.
- **AC-R3 (N):** Gift dice1 = `honor`:
  - PC: permanent 4, temporary 9, źródłowe `roll` 0 → 4 kości, etykieta Honor;
  - legacy Werewolf: `renown.honor.permanent` 4, temporary 9 → 4 kości.
  
  Liczbę kości sprawdza się na karcie czatu (rolls `1d10` = 4).
- **AC-R4 (N):** zmiana tylko permanent Honor 4 → 0 → 4 daje 4, 0, 4 kości na PC i legacy. Zmiana samego temporary nie zmienia wyniku.
- **AC-R5 (N):** wynik z AC-R3 nie zależy od `rollSettings` (true i false) ani od `usebothrolls`.
- **AC-R6 (N):** Other Trait dice1 = `glory`, `honor` i `wisdom` (oraz kategoria Changing Breed na PC) daje permanent danej kategorii, a nie 0. Kategorie mają różne wartości kontrolne (np. 2/4/3), żeby wykryć pomylony klucz.
- **AC-R7 (N):** legacy Werewolf i Changing Breed: Other Trait dice1 oferuje `glory`, `honor` i `wisdom`. Nazwa w dialogu i na karcie czatu jest nazwą kategorii dla rasy (Black Spiral Dancer: honor → Infamy). Legacy Mortal i Vampire nie dostają tych pozycji.
- **AC-R8 (N):** Rank bez zmian względem fc15340: lista, wartość w Other Trait i `dialog-checkfrenzy`.
- **AC-R9 (N, F):** brak dodatkowych zapisów. Liczba i treść żądań `update*`/`updateEmbeddedDocuments` dla Actor/Item przy wczytaniu świata, otwarciu karty, F5 i rzutach Gift/Other Trait są identyczne z fc15340 dla GM i Observer (metoda pomiaru jak A-7/A-11 #1540). Źródłowe `roll`, `useroll` i `temporary` w bazie się nie zmieniają.
- **AC-R10 (N):** brak regresji. Pozostałe typy mocy (skróty list), Cnoty Łowcy po #1541, Path i Cnoty z 831-A, Willpower, Rage i Gnosis dają wyniki takie jak przed zmianą. Pełny `npm test` przechodzi.
- **AC-R11 (F):**
  - Firm Stance utworzony w kompendium świata z dice1 = Honor, upuszczony na PC Werewolf i na legacy Werewolf;
  - Honor permanent 3 i temporary 7: 3 kości, także po F5;
  - Black Spiral Dancer legacy: etykieta Infamy.

## 5. Testy regresji (propozycja)
- **T-R1** (AC-R1, AC-R2): macierz list Gift dla 20th i 5th × 3 konteksty, plus PC Rokea; pełne porównanie uporządkowanych tablic z oczekiwanymi.
- **T-R2** (AC-R3, AC-R4, AC-R5): rzuty przez produkcyjne `DialogPower` → `DiceRoller`, z asercjami na ChatMessage (rolls i tytuł). Pada na fc15340 (0 kości).
- **T-R3** (AC-R6, AC-R7): Other Trait przez `DialogRoll`, PC i legacy, różne wartości kategorii. Pada na fc15340 (PC 0; legacy brak pozycji).
- **T-R4** (AC-R8, AC-R10): kontrole Rank, frenzy i pozostałych list (skróty z fc15340).
- **T-R5** (AC-R9): rejestr żądań zapisu w atrapie (Node) i pomiar w Foundry (Charon).
- **T-R6** (AC-R11): Foundry, ręcznie.

## 6. Otwarte punkty i zależności
- **Źródło pierwotne Firm Stance:** nieprzeczytane. Trudność rzutu nieznana (wyrmfoe jej nie podaje). Przed implementacją warto potwierdzić s. 153 i trudność.
- **Zależność:** wariant PC z §2.4 wymaga scalenia PR #1541. Jeśli #1541 się opóźni, alternatywą jest bezpośredni odczyt `permanent` w dialogach. Taki wariant ma więcej gałęzi i jest niespójny z #1541, więc go nie rekomenduję.
- **Black Spiral Dancer i inne rasy legacy:** etykiety pochodzą z `GetShifterRenownName`. Pełną listę ras do sprawdzenia w T-R3 trzeba wziąć z tej funkcji.
- **Kinfolk PC** (Splat z Gnosis): jeśli Splat ma Advantages Renown, obowiązuje ta sama reguła. Nie sprawdzałem, które Splaty Kinfolk je mają.
