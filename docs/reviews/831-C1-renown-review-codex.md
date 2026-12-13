# 831-C1: niezależna recenzja raportu Codexa o Renown

Moros, 2026-12-13. Kod nie był zmieniany.
- **Recenzowany raport:** fork `ThresholdOps/Foundry_WoD20`, commit `d65fb1bcd85e2dfd2e51b4917416e41f52b6fa59`, `docs/reviews/831-renown/README.md`, wraz z `renown.test.mjs` i `results.tap`.
- **Baza kodu:** `fc15340ee24fddd1102cb1d3bc05df201f0b801c` (7.6.0).
- **Porównanie z:** moja propozycja z `831-C1-renown-rules.md` @ `7ee491e`, §2.4 (rozszerzenie mechanizmu #1541).

## Werdykt
**Raport Codexa: ACCEPT z czterema poprawkami (P-1..P-4).** Odczyt permanent Renown w chwili rzutu jest spójniejszy niż moja propozycja rozszerzenia #1541. **Wycofuję §2.4 mojego raportu w części dotyczącej PC.** Pozostałe rozstrzygnięcia mojego raportu (permanent, jednolitość kategorii, Rank poza zakresem, granica z #1446) zostają, z poprawkami poniżej.

**Reprodukcja:** `renown.test.mjs` uruchomiony przeze mnie na czystym fc15340 (Node 22.23.5, classic-level 3 na kopii paczek) daje **9/9**. Odczyt kodu potwierdza:
- legacy `DialogPower` nie czyta `system.renown`;
- PC dice2 sprawdza najpierw Ability, potem `getAdvantage(...).system.roll` (`dialog-power.js:385-395`);
- legacy etykieta zależy od plemienia lub rasy (`handlebars.js:287-296`).

## Porównanie dwóch rozwiązań
| Kryterium | Odczyt w chwili rzutu (Codex) | Pochodne `roll` z #1541 (Moros) | Lepsze |
|---|---|---|---|
| Rzeczywiste zero | permanent 0 daje 0, jawnie testowane | `roll = permanent` daje 0 | remis |
| Własne Advantages MG | inne ID w grupie `renown` = „unhandled”, zachowuje zapisane `roll` (kontrola: 5) | mój predykat „group renown, id ≠ rank” nadpisałby `roll` każdej własnej Zalety w tej grupie | **Codex** |
| Jawnie włączone `useroll` | zachowuje efektywny `roll` i ustawienia (kontrola: 13 przy `usebothrolls`) | wymagałoby dopisania warunku `useroll=false` (jak #1541); w moim raporcie go nie było | **Codex** |
| Oba pola Gift | odczyt w obu polach istniejącymi ścieżkami | na PC oba pola czytają `system.roll`; na legacy i tak potrzebna nowa gałąź | remis w odczycie; różnica dotyczy tylko selektora (P-3) |
| Brak dodatkowych zapisów | nic nie zmienia danych ani w przygotowaniu, ani w rzucie | pochodne `roll` żyje w pamięci; kliknięcie kropki (`action-helpers.js:950-995`: `duplicate(item)` → `item.update`) może wysłać pochodne `roll` do bazy, co #1540 musiał wprost wykluczać (A-8/T-2) | **Codex** |
| Edycja Itemu bez aktora | dotyczy tylko selektora, odczyt nie zależy od aktora | jw. | remis |
| Zależność od #1541 | brak | czeka na scalenie | **Codex** |
| Dalszy rozwój #831 (831-D resolver) | funkcja „klucz cechy + aktor → wartość, etykieta albo unhandled” jest zalążkiem wspólnego resolvera | dodaje drugi przypadek specjalny w warstwie danych | **Codex** |
| #1446 (premia równa wartości cechy, np. Trick Shot) | ta sama funkcja może dostarczyć wartość premii w chwili rzutu | premia musiałaby czytać `roll`, czyli zależeć od kolejności przygotowania danych | **Codex** |
| Changing Breeds | ograniczone do PC Werewolf i trzech ID | obejmuje wszystkie kategorie | **Moros** (P-1, P-2) |

Konsekwencja: #1541 (Cnoty Łowcy) naprawia istniejące pole `roll`, które legacy wylicza z permanent. Renown nie ma takiego pola, więc dwa mechanizmy nie są niespójnością, tylko odzwierciedlają różne dane.

## Poprawki do raportu Codexa
- **P-1, kategorie Changing Breeds na PC.** Lista obsługiwanych ID ma obejmować wszystkie kategorie Renown z paczki 7.6.0 (glory, honor, wisdom, ferocity, cunning, infamy, obligation, chie, toku, kagayaki, humor, succor, valor, harmony, innovation, obedience), a nie tylko Werewolf i trzy ID. Warunki pozostają jak u Codexa:
  - `group === "renown"`;
  - ID z tej jawnej listy;
  - `useroll === false`.
  
  `rank` jest wykluczony. Własne ID MG dają „unhandled”. Zgodnie z W20 s. 245 temporary nie ma skutku mechanicznego, więc reguła permanent dotyczy każdej kategorii.
- **P-2, legacy Changing Breed.** Odczyt `system.renown[key].permanent` obejmuje typy Werewolf **i Changing Breed** (oba dziedziczą szablon `werewolf`). Etykieta pochodzi z `GetShifterRenownName` z `tribe` albo `changingbreed`, jak w `handlebars.js:287-296`.
- **P-3, selektor Gift.**
  - **Odczyt** w obu polach: TAK, bo zapisane dane muszą działać niezależnie od pola.
  - **Wybór** w edytorze: Honor, Glory i Wisdom tylko w dice1. Pojedyncza pula Firm Stance wymaga jednego pola. Dice2 Gift to dziś lista Zdolności, a dodanie tam Renown bez Atrybutów tworzyłoby asymetrię, o którą nikt nie prosił.
  - Na PC Changing Breed dice1 dopisuje posiadane kategorie z P-1 (bez Rank i bez duplikatów), bo statyczna lista Itemu bez aktora nie zna rasy. Ograniczenie: autor Daru Changing Breed w kompendium ma do wyboru tylko glory, honor i wisdom.
  - Glory i Wisdom: dopuszczam jako składniki bezpośrednie dla własnych Darów (ta sama reguła i te same dane). Nie wyprowadzać ich z tekstu Daru.
- **P-4, Other Trait jako osobne zgłoszenie.** Zgodnie z decyzją Mandora (2026-12-13) zgłoszenie powstaje po potwierdzeniu w Foundry 14.371 (PC Werewolf, Honor 4, Other Trait dice1 = Honor → dziś 0 kości). Poprawka używa tej samej funkcji odczytu. Selektor Other Trait się nie zmienia. Legacy Other Trait (brak pozycji Renown) to rozszerzenie selektora, a nie błąd, więc zostaje poza tym zgłoszeniem.

## Kryteria: zmiany względem mojego raportu
- **AC-R1** (lista Gift): bez zmian, tylko dice1. Dice2 identyczne z fc15340 (P-3).
- **AC-R3** (rzut Gift): wynik ma być taki sam niezależnie od pola. Wiersze Codexa: Honor/puste, puste/Honor (4); Wits/Honor, Honor/Wits (7); na PC i legacy.
- **AC-R6/AC-R7** (Other Trait): przenoszę do osobnego zgłoszenia (P-4).
- **Nowe AC-R12:** własna Zaleta MG w grupie `renown` z innym ID, kategoria z `useroll=true` (`usebothrolls`) i Ability o tym samym ID zachowują zachowanie z fc15340 (kontrole Codexa: 5, 13, pierwszeństwo Ability).
- **Nowe AC-R13:** PC Changing Breed (np. Rokea, Valor 3) oraz legacy Changing Breed (Honor 3 z etykietą rasy) dają 3 kości w Gift dice1.
- **AC-R9** (brak zapisów): bez zmian. Przy odczycie w chwili rzutu mierzy się tylko rzut (Codex), a nie przygotowanie danych.

## Otwarte
- Źródło pierwotne Firm Stance (W20 Changing Ways) nadal nieprzeczytane. Codex też opiera się na źródle wtórnym i nazywa permanent „założeniem do potwierdzenia”. Moje uzasadnienie permanent: W20 Core s. 245.
- Foundry: Other Trait (P-4) i Gift po implementacji (Charon).
