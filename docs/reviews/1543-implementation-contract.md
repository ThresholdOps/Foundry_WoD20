# Kontrakt implementacyjny: Other Trait na PC rzuca 0 kości dla Renown (upstream issue 1543)

Moros, 2026-12-13. Kontrakt jest ZAMKNIĘTY. Implementuje Codex, recenzuje Moros, Foundry sprawdza Charon. Kod systemu nie był zmieniany.

- **Baza:** upstream `JohanFalt/Foundry_WoD20` main `fc15340ee24fddd1102cb1d3bc05df201f0b801c` (7.6.0), `npm test` 448/448.
- **Zgłoszenie:** https://github.com/JohanFalt/Foundry_WoD20/issues/1543.
- **Potwierdzenie (wg Mandora, Foundry 14.371, czysty upstream, bez modułów):** PC Werewolf, Honor permanent 4 i temporary 9, Other Trait dice1 = Honor → **0d10**, przed F5 i po F5.
- **Podstawa decyzji:**
  - recenzja `docs/831-renown-rules` @ `aeb01c8` (`831-C1-renown-review-codex.md`, werdykt ACCEPT z P-1..P-4);
  - raport Codexa `d65fb1b` (`docs/reviews/831-renown/`, sonda 9/9 odtworzona przez Morosa na fc15340);
  - reguła W20 Core s. 245: temporary Renown nie ma skutku mechanicznego.

## 1. Przyczyna (VERIFIED, odczyt kodu i Node)
Na PC kategorie Renown to osadzone Advantage z `group: "renown"`, `useroll: false` i `roll: 0` z paczki. `_handleAdvantagesCalculations` (`wod-item-base.js:296-315`) liczy `roll` tylko przy `useroll`, więc `roll` zostaje 0. Selektor Other Trait na PC oferuje każdą widoczną Advantage (`power-roll.js:94-99`). `DialogRoll` dla dice1 na PC czyta `api.getAdvantage(key).system.roll` (`dialog-trait.js:130-135`), a więc 0.

## 2. Rozstrzygnięcie sposobu odczytu
**Odczyt permanent w chwili rzutu przez jedną, czystą funkcję pomocniczą. Bez pochodnego `roll`, bez zmiany `useroll` i bez zapisu.**

| Kryterium | Uzasadnienie |
|---|---|
| PR #1541 (niescalony) | #1541 wylicza pochodne `roll` dla `group: "huntervirtue"` w `AdvantageDataModel`. Predykat #1543 dotyczy tylko `group: "renown"`, więc oba mechanizmy są rozłączne. #1543 nie zależy od #1541 i nie zmienia plików, które #1541 zmienia. Kolejność scalenia jest dowolna. Jeśli #1541 wejdzie pierwszy, wystarczy rebase; konfliktu się nie oczekuje. |
| Dlaczego nie mechanizm #1541 | Renown nie ma pola `roll` z regułą wyliczania (legacy też go nie ma). Pochodne `roll` w pamięci może trafić do bazy przy `duplicate(item)` → `item.update` po kliknięciu kropki (`action-helpers.js:950-995`). Szeroki predykat nadpisałby też własne Zalety MG. |
| Dlaczego nie `useroll = true` | Włącza regułę `rollSettings` i daje min(permanent, temporary) albo sumę, wbrew s. 245. Zmienia też dane paczki. |
| #831 (831-C1 Gift, 831-D resolver) | Ta sama funkcja zostanie użyta w `DialogPower` (oba pola Gift) i rozszerzona o legacy (`system.renown`). To pierwszy element wspólnego resolvera cech. |
| #1446 (premia o wartości cechy) | Premia „+ permanent Glory” (Trick Shot) pobierze wartość z tej samej funkcji w chwili rzutu. |

## 3. Zakres
1. **Nowy moduł** `module/scripts/renown-helpers.js`, czysta funkcja, bez efektów ubocznych:
   - `RENOWN_TRAIT_IDS`: zamrożona lista 16 ID kategorii z paczki 7.6.0: glory, honor, wisdom, ferocity, cunning, infamy, obligation, chie, toku, kagayaki, humor, succor, valor, harmony, innovation, obedience. **Bez `rank`.**
   - `resolvePCRenownTrait(advantage)` zwraca `{ value, label }` albo `null`. Zwraca obiekt wtedy i tylko wtedy, gdy spełnione są wszystkie warunki:
     - `advantage?.type === "Advantage"`;
     - `system.group === "renown"`;
     - `RENOWN_TRAIT_IDS.includes(system.id)`;
     - `system.settings?.useroll !== true`.
   - Wartość: `parseInt(system.permanent)`, a gdy wynik nie jest liczbą skończoną, `0`. Rzeczywiste zero zostaje zerem.
   - Etykieta: `system.label` (lokalizację wykonuje wywołujący, jak dotąd).
   - Funkcja niczego nie zapisuje i niczego nie modyfikuje.
2. **`module/dialogs/dialog-trait.js`, gałąź PC dla dice1** (l. ok. 130): po `api.getAdvantage(...)` najpierw `resolvePCRenownTrait(advantage)`. Jeśli wynik nie jest `null`, ustawić `attributeValue = value` i `attributeName = localize(label)`. W przeciwnym razie zostaje dotychczasowa ścieżka `system.roll` bez zmian, łącznie z obsługą Willpower 5th.

**Poza zakresem:**
- legacy (Other Trait legacy nie oferuje Renown, więc to rozszerzenie, a nie defekt);
- Gift i `DialogPower` (831-C1);
- selektory i listy;
- dice2 Other Trait;
- Rank;
- dane paczek, migracje i zapisy;
- `api.rollAdvantage` (świadomie odmawia przy `useroll=false`);
- Cnoty Łowcy (#1541);
- premie (#1446).

## 4. Kryteria akceptacji
- **AC-1:** PC Werewolf, Honor permanent 4, temporary 9, `roll` 0. Other Trait dice1 = Honor, dice2 puste. Karta czatu (ChatMessage w teście) ma 4 obiekty `1d10`, a tytuł zawiera „<etykieta Honor> (4)”.
- **AC-2:** sama zmiana permanent 4 → 0 → 4 daje 4, 0 i 4 kości. Sama zmiana temporary (9 → 1) nie zmienia wyniku.
- **AC-3:** każde z 16 ID z `RENOWN_TRAIT_IDS`, każde z inną wartością permanent, daje swoją wartość, a nie wartość innej kategorii ani 0.
- **AC-4:** `rank` w grupie `renown` zachowuje wynik z fc15340 (zapisane `roll`).
- **AC-5:** własna Zaleta MG w grupie `renown` z ID spoza listy (np. `reputation`, permanent 4, `roll` 5) daje 5, tak jak na fc15340.
- **AC-6:** kategoria z listy z jawnie włączonym `useroll=true` zachowuje efektywne `roll` z obecnej reguły (np. permanent 4, temporary 9, `usebothrolls=true` → 13), tak jak na fc15340.
- **AC-7:** Zalety spoza grupy `renown` (Willpower, także 5th ze specjalizacją Composure/Resolve, Rage, Gnosis, Cnoty Łowcy) oraz Atrybuty w dice1 dają wyniki takie jak na fc15340.
- **AC-8:** wynik AC-1 jest taki sam przy `rollSettings` true i false.
- **AC-9:** brak zapisów. Podczas `getData` i rzutu nie ma wywołań `update`, `updateEmbeddedDocuments` ani `setFlag` na Actor/Item. Źródłowe `system.roll` (0), `useroll` (false) i `temporary` Itemu Honor po rzucie są identyczne jak przed nim. Mapa `actor.system.advantages` nie jest modyfikowana.
- **AC-10:** listy dice1 i dice2 Other Trait na PC i legacy oraz wszystkich innych typów są identyczne z fc15340.
- **AC-11:** legacy Werewolf i Changing Breed: Other Trait zachowuje się jak na fc15340 (bez nowych pozycji i bez zmian wyników).
- **AC-12:** `npm test` = 448 + nowe testy, bez porażek.
- **AC-13 (Foundry 14.371, Charon):**
  - PC Werewolf, Honor 4/9: Other Trait dice1 = Honor → 4d10 przed F5 i po F5; Honor 0 → 0d10;
  - sesja GM i Player-Owner;
  - rejestr żądań zapisu wokół samego rzutu: zero żądań Actor/Item;
  - wersja serwowanych plików podana w raporcie.

## 5. Testy regresji (Node, produkcyjne `DialogRoll` → `DiceRoller`, atrapy z `tests/helpers`)
| Test | AC | Na fc15340 |
|---|---|---|
| T-1 Honor 4/9 → 4 kości i tytuł | AC-1 | **pada** (0) |
| T-2 przejścia permanent 4→0→4 i temporary 9→1 | AC-2 | **pada** |
| T-3 macierz 16 ID z różnymi wartościami | AC-3 | **pada** |
| T-4 Rank, własna Zaleta MG, `useroll=true` | AC-4..AC-6 | przechodzi |
| T-5 Willpower (20th i 5th), Rage, Gnosis, Atrybut, Cnota Łowcy | AC-7 | przechodzi |
| T-6 `rollSettings` true/false | AC-8 | **pada** |
| T-7 szpieg zapisów i porównanie źródła przed i po | AC-9 | przechodzi |
| T-8 skróty list Other Trait i pozostałych typów | AC-10 | przechodzi |
| T-9 legacy Werewolf i Changing Breed | AC-11 | przechodzi |
| T-10 testy jednostkowe `resolvePCRenownTrait`: null dla braku Itemu, innej grupy, `rank`, ID spoza listy, `useroll=true`; 0 dla permanent 0, `undefined` i `"x"` | AC-3..AC-6 | n/d (nowy moduł) |

Mutacje, które recenzent sprawdzi: usunięcie warunku grupy, dopuszczenie `rank`, ignorowanie `useroll`, odczyt `temporary` zamiast `permanent`, `Math.max(permanent, temporary)`, pominięcie wywołania w `dialog-trait`. Każda musi zostać wykryta.

## 6. Kolejne kroki (poza tym kontraktem)
- **831-C1:** ta sama funkcja w `DialogPower` (odczyt w obu polach Gift), legacy `system.renown[key].permanent` z etykietą `GetShifterRenownName` (Werewolf i Changing Breed), selektor Gift dice1 (P-1..P-3 z recenzji).
- **#1446:** premia o wartości cechy Renown pobierana przez tę funkcję.
- **Źródło pierwotne Firm Stance:** nadal nieprzeczytane. Nie dotyczy #1543.
