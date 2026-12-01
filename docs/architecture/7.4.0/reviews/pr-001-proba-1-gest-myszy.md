# PR-001 · Próba 1 · Wymiana Splata myszą

**POTWIERDZONE (2/2).** W Foundry VTT 14.370 na commicie `159facb` gracz dwukrotnie wymienił `Vampire [modern]` na `Werewolf [modern]` przeciągnięciem myszy. Anulowanie zachowało całą postać. Po zatwierdzeniu i odświeżeniu obie postacie spełniły kryteria K3.

## Środowisko

| Element | Wartość |
|---|---|
| Instancja | Foundry VTT 14.370, Brave na macOS, 29 listopada 2026 |
| Świat | **PR001 – odbiór Splata** (`pr001-splat-acceptance`). Mandor wybrał dwie nowe postacie w tym świecie testowym po wykonaniu kopii zapasowej. |
| System | `worldofdarkness` 7.4.0, fork `ThresholdOps/Foundry_WoD20`, gałąź `fix/splat-replacement` |
| Badany commit | `159facbd18ed33348d7cf661b4e29353065f19aa` |
| Rodzic wskazany do K4 | `2ebef8ef9d8feded9f6238b74029eca9525e3054` |
| Gracz | `PR001-Gest-Gracz`, rola Player, uprawnienie Owner do obu postaci |

Przed próbą Charon sprawdził pakiet i porównał dwa pliki kodu pobrane z instancji z badanym commitem. Identyfikator Git pliku `module/scripts/drop-helpers.js` wynosił `ffb0aa89e323646ab04414570a13d17a221086f7`, a pliku `module/actor/template/pc-actor-sheet.js` wynosił `1d6f6fbfb25c322b6ee1b850ca4e302950f04f5f`. [Badany commit](https://github.com/ThresholdOps/Foundry_WoD20/commit/159facbd18ed33348d7cf661b4e29353065f19aa)

**Metoda (a).** Mandor naciskał przycisk myszy na pozycji w katalogu, przeciągał ją na odblokowaną kartę i puszczał przycisk. Latarka pochodziła z katalogu Items, oba Splaty z Compendium Packs → Templates. Mandor wybierał odpowiedź w dialogu i potwierdził odświeżenie świata przez ⌘R przed końcowymi eksportami. Charon porównał dane każdej postaci z jej wcześniejszymi eksportami.

## Wyniki

| Etap | Sprawdzane zachowanie | Obserwacja | Werdykt |
|---|---|---|---|
| K0 | Gracz może przeciągnąć zwykły przedmiot na świeżą kartę. | Na Gest-2 kolejne przeciągnięcia dodały kilka egzemplarzy `PR001 Latarka`. Mandor widział je w ekwipunku i usunął przed K1. Dokładnej liczby egzemplarzy nie zanotowano. | PASS |
| K1 | Pierwsza instalacja osadza dokładnie jeden Splat. | Na każdej postaci `settings.splat = vampire`, 37 Itemów, dokładnie jeden `Vampire [modern]`. | PASS 2/2 |
| K2 | „No” anuluje wymianę bez zmiany danych. | Na obu kartach pojawił się dialog. Po „No” pełne obiekty JSON przed gestem i po nim były identyczne. Zachowały się dane `system`, wszystkie 37 Itemów, ich kolejność i ID. | PASS 2/2 |
| K3 | „Yes” wymienia Splat, zachowuje zwykły przedmiot i zapisuje właściwą kartę, zasoby i formy. | Po ⌘R na każdej postaci było 49 Itemów, w tym jeden `Werewolf [modern]` i jedna `PR001 Latarka`. Typ aktora `PC`, pola `settings.splat`, `settings.game` i `settings.variantsheet` równe `werewolf`. Obecne Rage, Gnosis i pięć form. | PASS 2/2 |
| K4 | Porównanie z rodzicem po powtarzalnym niepowodzeniu K1–K3. | K1–K3 przeszły na obu postaciach. Warunek uruchomienia K4 nie wystąpił. | NOT RUN |

## Co zachowało się po odświeżeniu

Dla każdej postaci pełny obiekt JSON z 18:54 był identyczny z jej eksportem z 17:34, wykonanym już po „Yes”. Porównanie objęło wszystkie 49 Itemów z ich ID. Poniższe godziny podano dla Warszawy.

| Postać | Eksporty przed i po „No” | ID Wampira w obu | Eksporty przed i po ⌘R | ID Wilkołaka w obu | ID latarki w obu |
|---|---|---|---|---|---|
| PR001-Gest-1 | 13:58:20 i 17:17:58 | `BnFqqGz4E8axYqRu` | 17:34:39 i 18:54:03 | `MVdEM4Yb3sWqozuB` | `IFtZYvNvFuWVzvNI` |
| PR001-Gest-2 | 13:58:26 i 17:18:05 | `A0SHUCaAOcF12Xvb` | 17:34:43 i 18:54:07 | `CUc11zJEi3mMP6qF` | `LnjXSUSmnhfVSBC0` |

Na obu postaciach **Rage** i **Gnosis** miały po 0 punktów stałych, 0 tymczasowych i maksimum 10. Pięć osadzonych Itemów typu `Trait` z `system.type = wod.types.shapeform` nosiło nazwy **Homid, Glabro, Crinos, Hispo i Lupus**. Wariant karty odczytano z pola `settings.variantsheet`.

## Klasyfikacja problemów

**BRAK POMIARU** dotyczy oddzielnego, wcześniejszego podejścia Charona. Po jednym przeciągnięciu latarki narzędziem sterującym wskaźnikiem eksport Gest-1 zawierał 0 Itemów. Charon zatrzymał to podejście na K0. Wyniki w tabeli dotyczą późniejszej próby wykonanej myszą przez Mandora.

OUT OF SCOPE — Po wymianie obie postacie zachowały wcześniejsze ID `Bloodpool [10]`, `Path - Humanity` i trzech Virtues. Kryteria tej próby nie rozstrzygały, które z tych cech powinny pozostać na karcie Wilkołaka.
