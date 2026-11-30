# WoD20 #1488 — odbiór modyfikatorów ruchu w Foundry

**PASS.** Na karcie PC z chodem bazowym 7 samodzielny przedmiot Bonus i bonus osadzony w Power dały zgodne wyniki. W obu edytorach ponowne otwarcie pokazało zapisaną wartość. Po przeładowaniu klienta dwa połączone efekty nadal dawały chód 16. Na drugiej postaci, wilkołaku w formie Lupus, mnożnik chodu zapisany w oficjalnym 7.4.0 działał po aktualizacji bez ponownej edycji.

| Środowisko | Wartość |
|---|---|
| Data i tester | 30 listopada 2026, Charon, sesja Gamemaster |
| Foundry i klienci | Foundry VTT 14.371 na obu etapach. Edytory sprawdzono w Brave na macOS. Odczyty porównawcze Lupusa wykonano w przeglądarce wbudowanej w ChatGPT. |
| Świat | `wod20-1488-acceptance` |
| Kod | `ThresholdOps/Foundry_WoD20` · `a24a1ac5195032dc8622ef7663c8d5963b209377` · rodzic `6746e15` |
| Potwierdzenie wdrożenia | 106 plików JavaScript i `system.json` podanych przez serwer zgodnych z badanym commitem |
| Postać | `QA 1488 Movement` · `Actor.KH67GB0QraqIWebX` |
| Efekty | przedmiot `QA 1488 Bonus` · moc `QA 1488 Power` z bonusem ruchu |

## Wyniki na karcie postaci

Wartości w dwóch ostatnich kolumnach podano jako **wartość pola po ponownym otwarciu → Walk na karcie**. Podczas próby każdego edytora drugi efekt miał wartość +0. Każdy z błędnych wpisów wklejono osobno przy zapisanym mnożniku 3.

| Tryb | Wklejony tekst | Przedmiot Bonus | Bonus w Power |
|---|---|---|---|
| Dodawanie | `+2` | `2` → 9 | `2` → 9 |
| Dodawanie | `−2` (minus typograficzny) | `-2` → 5 | `-2` → 5 |
| Mnożenie | `×0.5` | `0.5` → 3,5 | `0.5` → 3,5 |
| Mnożenie | `x0.5` (litera x) | `0.5` → 3,5 | `0.5` → 3,5 |
| Mnożenie | `½` | ostrzeżenie, `3` → 21 | ostrzeżenie, `3` → 21 |
| Mnożenie | `2²` | ostrzeżenie, `3` → 21 | ostrzeżenie, `3` → 21 |

**Połączenie efektów.** Samodzielny Bonus ×2 dał chód 14. Dodanie +2 z Power podniosło go do **16**. Po przeładowaniu przeglądarki i ponownym otwarciu postaci zakładka Combat pokazała Walk 16. W Effects pozostały wiersze `QA 1488 Bonus · walk ×2` i `QA 1488 Power · walk +2`.

## Jak wykonano próbę

W Brave użyłem systemowego schowka macOS i skrótów ⌘C / ⌘V. Odczytałem treść pola przed opuszczeniem go klawiszem Tab, zamknąłem edytor, odczytałem Walk w zakładce Combat i otworzyłem edytor ponownie. W edytorze mocy zapisywałem prawidłowe zmiany przyciskiem Save. Przy obu błędnych wpisach Foundry przywróciło 3 zaraz po opuszczeniu pola, a w edytorze mocy Save pozostał nieaktywny.

Wstępną próbę wklejania w przeglądarce wbudowanej w ChatGPT wyłączyłem z oceny edytorów. W kontroli wklejenie zwykłej nazwy mocy również pozostawiało przycisk Save nieaktywny, podczas gdy wpisanie nazwy z klawiatury go uaktywniało.

## Stary mnożnik na wilkołaku w formie Lupus

Na oficjalnym WoD20 7.4.0 (`32e360a6953d41685bc605ba2cc68e9998b2f9b8`) przygotowałem oddzielną postać testową na podstawie eksportu wilkołaka. Włączyłem wyłącznie formę Lupus. W edytorze 7.4.0 zapisałem wartość `2` na samodzielnym przedmiocie `QA 1488 Legacy Walk` dla chodu. Pomiary pochodzą z zakładki **Combat** tej samej postaci `QA 1488 Legacy Lupus` (`Actor.4L944luSnPqyVnov`).

| Moment odczytu | Stan bonusu chodu | Walk | Jog | Run |
|---|---|---:|---:|---:|
| 7.4.0, kontrola | Wyłączony | 14 | 26 | 46 |
| 7.4.0, po włączeniu | Włączony | 28 | 26 | 46 |
| 7.4.0, po przeładowaniu klienta | Włączony | 28 | 26 | 46 |
| `a24a1ac`, pierwsze otwarcie karty po zmianie kodu | Włączony, bez edycji | **28** | **26** | **46** |

Codex na VPS podał, że porównał 100 plików świata przed podmianą kodu i po niej, z identycznym wynikiem bajt po bajcie. Po podmianie niezależnie porównałem z drzewem badanego commita 106 plików JavaScript, `system.json` i `template.json` pobranych z uruchomionej instancji. Wszystkie były zgodne. Wszedłem do nowej sesji GM, otworzyłem kartę i odczytałem trzy prędkości bez zmiany formy, przełączania bonusu ani otwierania jego edytora. W **Effects** ten sam przedmiot (`L1488LegacyWalk2`) był aktywny i miał opis `walk ×2`.

Oba eksporty Foundry wskazują ten sam UUID aktora, identyczny zestaw 43 ID przedmiotów i wyłącznie aktywną formę Lupus. W obu bonus ma `type=movement_buff`, `settingtype=walk`, `value=2` i `isactive=true`. W eksporcie 7.4.0 brak pola `movementmode`. W eksporcie po aktualizacji odczytałem `movementmode="multiply"`. Ten drugi odczyt opisuje zawartość eksportu. Rozstrzygającym pomiarem działania jest chód 28 na karcie.

| Eksport aktora | SHA-256 pliku JSON |
|---|---|
| 7.4.0 po przeładowaniu | `8cb8599a79cf894e9f5e1114532b0fdadccf34beaa6fbaedc30e472afff67a3a` |
| Po aktualizacji na `a24a1ac` | `046be8d03dd15747871f45519c2363165b6ab685d329383c4395dc6acf63feae` |

**PASS dla starego bonusu chodu.** Trucht i bieg były odczytami kontrolnymi. Osobne modyfikatory truchtu i biegu, ujemny mnożnik z ograniczeniem do zera oraz stary bonus zapisany wewnątrz Power pozostają poza tym pomiarem w Foundry.

## Decyzja przed PR-em

**Gotowe do PR-a.** Próby w Foundry objęły oba edytory i mnożnik zapisany w poprzedniej wersji. Powtórzony zestaw testów w Node dał 227/227. W opisie PR-a warto zostawić Johanowi do decyzji kolejność działań, która przy bazie 7 daje `7 × 2 + 2 = 16`. W siedmiu tłumaczeniach doszły dwa klucze (`flatmovement`, `invalidmovementvalue`) i zmieniła się podpowiedź `movebonushint`. Test parsera w Node potwierdza przyjętą interpretację przecinka dziesiętnego (`1,000` daje `1`).

[Badany commit na forku](https://github.com/ThresholdOps/Foundry_WoD20/commit/a24a1ac5195032dc8622ef7663c8d5963b209377) · [Zgłoszenie #1488](https://github.com/JohanFalt/Foundry_WoD20/issues/1488)
