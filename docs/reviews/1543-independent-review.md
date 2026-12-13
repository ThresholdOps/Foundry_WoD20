# Niezależna recenzja #1543 — Other Trait i permanent Renown na PC

**Werdykt: ACCEPT dla AC-1–AC-12.** Na karcie PC Werewolf z Honor permanent 4, temporary 9 i źródłowym roll 0 rzut Other Trait daje cztery kości 1d10 i tytuł `Honor (4)`. Na bazie ta sama próba dała zero kości. AC-13 pozostaje do odbioru przez Charona w Foundry 14.371.

| Przedmiot | Rewizja |
|---|---|
| Oceniony wierzchołek gałęzi `fix/1543-renown-other-trait-rolls` | [8260db3522c8cdb65e06275c779f5203ae0f28f4](https://github.com/ThresholdOps/Foundry_WoD20/commit/8260db3522c8cdb65e06275c779f5203ae0f28f4) |
| Baza i bezpośredni rodzic | [fc15340ee24fddd1102cb1d3bc05df201f0b801c](https://github.com/ThresholdOps/Foundry_WoD20/commit/fc15340ee24fddd1102cb1d3bc05df201f0b801c) |
| Zamknięty kontrakt | [315dcdb98516ce8296781de9b24c21ddef85e6c3](https://github.com/ThresholdOps/Foundry_WoD20/blob/315dcdb98516ce8296781de9b24c21ddef85e6c3/docs/reviews/1543-implementation-contract.md) |
| Zgłoszenie | [JohanFalt/Foundry_WoD20#1543](https://github.com/JohanFalt/Foundry_WoD20/issues/1543) |

## Zakres i ustalenie

Diff obejmuje trzy pliki. Nowa funkcja rozpoznaje 16 identyfikatorów kategorii w grupie `renown`. Dla takiej Advantage odczytuje `permanent`, jeśli `useroll` nie jest jawnie włączone. Wywołuje ją dialog Other Trait w gałęzi PC dla `dice1`. Trzeci plik zawiera testy. [Pełny diff](https://github.com/ThresholdOps/Foundry_WoD20/commit/8260db3522c8cdb65e06275c779f5203ae0f28f4)

**Jedno ustalenie nieblokujące.** W teście AC-6 atrapa wpisuje wyliczone 13 do źródła i kopiuje je na Item. Dodatkowa mutacja odczytująca `advantage._source.system.roll` w dotychczasowej ścieżce Advantages przeszła wszystkie 31 testów. W niezależnej próbie źródłowe `roll` wynosiło 0, a efektywne `roll` na Itemie wynosiło 13. Baza i oceniany SHA rzuciły 13 kośćmi, a mutant rzucił 0. Taką parę wartości warto zachować w teście repozytoryjnym. [Przygotowanie atrapy](https://github.com/ThresholdOps/Foundry_WoD20/blob/8260db3522c8cdb65e06275c779f5203ae0f28f4/tests/renown-other-trait-rolls.test.mjs#L60-L65) · [Test AC-6](https://github.com/ThresholdOps/Foundry_WoD20/blob/8260db3522c8cdb65e06275c779f5203ae0f28f4/tests/renown-other-trait-rolls.test.mjs#L132-L136)

## Weryfikacja poszczególnych AC

| Kryterium | Wynik niezależnej weryfikacji |
|---|---|
| AC-1 | Honor 4/9 daje cztery obiekty `1d10` i `Honor (4)` w treści karty czatu. |
| AC-2 | Zmiana permanent 4 → 0 → 4 daje 4 → 0 → 4 kości. Zmiana samego temporary z 9 na 1 zachowuje 4. |
| AC-3 | Lista odpowiada wszystkim 16 kategoriom w paczce Splatów. Każdy identyfikator odczytuje własną wartość w macierzy z rozróżnialnymi ocenami. |
| AC-4 | Rank zachowuje dotychczasowy odczyt skonfigurowanego roll. Przy efektywnym roll 2 obie rewizje dały 2. |
| AC-5 | Na obu rewizjach własne `renown/reputation` dało 5, a `custom/honor` dało 6. |
| AC-6 | Przy `useroll=true` obie rewizje dały 13 dla sumy 4 + 9. Dla pary 4/1 dały 1 przy regule minimum i 4 przy regule stałej wartości. |
| AC-7 | Willpower 20th i 5th, specjalizacje Composure/Resolve, Rage, Gnosis, Zeal i Wits przeszły kontrole regresji. |
| AC-8 | Standardowe Honor dało 4 przy obu wartościach `rollSettings`. |
| AC-9 | Podczas przygotowania dialogu i rzutu zarejestrowano zero wywołań `update`, `updateEmbeddedDocuments` i `setFlag` na Actor/Item. Źródło Itemu oraz mapa aktora zachowały wartości. Dodatkowa mutacja zapisująca wynik do `advantage.system._source.roll` spowodowała 22 porażki. |
| AC-10 | Obie rewizje wygenerowały identyczne 5900 par list dice1/dice2 dla 115 Splatów PC, dwóch modeli legacy i Itemu bez aktora, w konfiguracjach 20th i 5th. |
| AC-11 | Legacy Werewolf i Changing Breed zachowały bazowe wyniki rzutów. |
| AC-12 | Pełny `npm test` zakończył się kodem 0 na obu rewizjach. Po przeliczeniu nazwanych przypadków w osobnych procesach wynik wyniósł 448/448 na bazie i 479/479 na ocenianym SHA. |
| AC-13 | Poza zakresem tej recenzji Node. Charon sprawdza sesje GM i Player Owner, F5, wersję serwowanych plików i rejestr żądań zapisu w Foundry 14.371. |

## Czułość testów i wyniki mutacji

Nowy plik testowy uruchomiony na bazie dał 9 wyników pozytywnych i 22 negatywne (kod 1). Wśród porażek 21 stanowiły asercje zachowania, a jedna wynikała z braku nowego modułu na bazie. Na ocenianym SHA wszystkie 31/31 przypadków przeszło przed mutacjami i po ich wyłączeniu (kod 0).

| Mutacja wymagana kontraktem | Liczba testów, które ją wykryły |
|---|---:|
| Usunięcie warunku grupy `renown` | 2 |
| Dopuszczenie `rank` | 2 |
| Zignorowanie jawnego `useroll=true` | 2 |
| Odczyt `temporary` zamiast `permanent` | 21 |
| Użycie `Math.max(permanent, temporary)` | 14 |
| Pominięcie wywołania funkcji w `DialogRoll` | 21 |

Każdy z sześciu przebiegów zakończył się kodem 1 na asercjach. Testy wykonano na odizolowanych kopiach rewizji, z Node 22.23.2. Do uruchomienia pojedynczego pliku użyto `node --experimental-test-isolation=none --test --test-reporter=tap tests/renown-other-trait-rolls.test.mjs`. Mutacje stosowano w pamięci procesu. Po zakończeniu sumy obiektów Git obu plików produkcyjnych odpowiadały ocenianemu commitowi.

**Decyzja.** W zakresie AC-1–AC-12 recenzja nie wykazała poprawki blokującej PR. Odbiór AC-13 wymaga osobnego wyniku z Foundry.
