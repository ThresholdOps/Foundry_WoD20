# 831-B: aliasy Cnót i rozstrzyganie cechy w rzucie mocy

Moros, 2026-12-20. Analiza niezależna. Materiałów Codexa dotyczących 831-B nie czytałem.
Kod produkcyjny i istniejąca dokumentacja architektury: bez zmian. Nic nie poszło do upstreamu.

- **Baza referencyjna:** upstream `JohanFalt/Foundry_WoD20` main `3d598d94ec52c812a4b510111ed47b164ef583cc`.
- **831-A:** PR #1542, `686a18ac270a1b85cac441b529baa579bfdd6568` (gałąź forka `feature/831-combination-roll-traits`). Na nim powtórzyłem próbę: pule i karty czatu są identyczne jak na bazie, zmieniły się tylko listy Combination (patrz [03](03-architektura.md)).
- **Kontrakt poprzedniego etapu:** `docs/831-analysis` @ `5f72860`, `docs/reviews/831-A-implementation-contract.md`.

## Werdykt

**Dla wampira (V20, V20 Dark Ages) Conscience/Conviction oraz Self-Control/Instinct to jedno mechaniczne miejsce z dwiema możliwymi cechami.** Postać ma zawsze dokładnie jedną z pary, wybraną przez Drogę. Rzut zapisany jako „X + Self-Control” wykonuje się Instinct, jeśli postać ma Instinct. To reguła wprost (V20 s. 315), a nie interpretacja. VERIFIED.

**Nie są to jednak cechy w pełni wymienne.** Podręczniki znają wyjątki, w których liczy się konkretna Cnota: moc dostępna tylko dla Conscience (Eye of Unforgiving Heaven, V20 DA s. 314), Wada niedostępna dla Conviction (Guilt-Wracked, V20 s. 486), inna mechanika szału dla Instinct (V20 s. 314–315). Wszystkie znalezione wyjątki są **warunkiem użycia albo osobną mechaniką**, a nie innym składnikiem puli. VERIFIED (przykłady), INFERRED (uogólnienie).

**Poza wampirem nazwa „Conviction” oznacza inne cechy.** U Demona to trzecia Cnota obok Conscience i Courage, a u Łowcy to osobna pula 1–10 niebędąca Cnotą. Utożsamianie po nazwie jest błędem. VERIFIED w danych systemu, UNKNOWN w podręcznikach (brak DtF i HtR w folderze).

**Obecna implementacja realizuje regułę wampira poprawnie w puli** (zapis to klucz miejsca, wartość i nazwa przychodzą od właściciela, także po zmianie Drogi). **Gubi natomiast wybór autora w formularzu** (dwie pozycje o tej samej wartości) i **myli Demona** (pozycja „Conviction” rzuca Conscience Demona; na legacy „Self-Control” rzuca Conviction Demona; na PC „Self-Control” daje po cichu 0). VERIFIED w Node.

## Rekomendacja (szczegóły w [04](04-modele.md))

**Model M1: zostawić zapis jako klucz miejsca i rozstrzyganie przy rzucie po właścicielu. Zmienić tylko etykiety selektora:** jedna pozycja na miejsce, „Conscience / Conviction” i „Self-Control / Instinct”, w trzech statycznych blokach `power-roll.js`. Bez nowego resolvera, bez migracji, bez nowych kluczy lokalizacji. Wartości zapisane w istniejących mocach nie zmieniają się.

Demon i Łowca zostają poza 831-B jako osobne zgłoszenia (rozbieżność PC/legacy Demona, Conviction Łowcy = 0 z tej samej przyczyny co #1540/#1543). Wyjątki typu „tylko Conscience” to warunek użycia, który 831-A §4 już wyłączył z #831.

## Jeden następny ruch

Mandor rozstrzyga **D-1** z [05](05-kontrakt-odbioru.md) §7: czy przyjmujemy M1 (scalone etykiety) jako zakres 831-B. Reszta kontraktu od tego zależy.

## Pliki

| Plik | Treść |
|---|---|
| [01-mechanika.md](01-mechanika.md) | V20 i V20 Dark Ages: reguła zastępowania, zmiana Drogi, przykłady mocy i wyjątki, ze stronami |
| [02-inne-linie.md](02-inne-linie.md) | Demon, Hunter i inne linie: znaczenia „Conviction”, kolizje semantyczne i techniczne |
| [03-architektura.md](03-architektura.md) | Model danych PC i legacy, Splaty, `useroll`, selektory, rozstrzyganie puli; wyniki próby Node |
| [04-modele.md](04-modele.md) | Modele M0–M4, konsekwencje, rekomendacja |
| [05-kontrakt-odbioru.md](05-kontrakt-odbioru.md) | Propozycja kontraktu odbioru: AC, macierz, testy, mutacje, Foundry, granice, decyzje |
| `probe-831B.test.mjs` | Próba Node (uruchamiać z `tests/` czystego repo), sha256 `985875bb…9e15` |
| `probe-output-3d598d9.txt`, `probe-output-686a18a.txt` | Wyniki próby na bazie i na 831-A |
| `select-duplicate-values.cjs` | Próba Playwright: zachowanie `<select>` z dwiema opcjami o tej samej wartości |

## Statusy

VERIFIED: potwierdzone źródłem (PDF podręcznika, strona drukowana) albo pomiarem (Node, Chromium). INFERRED: interpretacja. HYPOTHESIS: wymaga sprawdzenia. UNKNOWN: brak danych.

**Źródła podręcznikowe:** PDF-y z folderu Mandora WoDv20 (Mac „air”), odczytane 2026-12-20 przez `pdftotext`. Strony podaję drukowane: V20 = strona PDF − 8, V20 Dark Ages = strona PDF − 1 (sprawdzone na stopkach). Źródeł wtórnych nie używałem jako potwierdzenia.

**Ograniczenia:** wyniki kodu pochodzą z Node z atrapami z `tests/helpers`, nie z Foundry. Foundry: NOT RUN. Demon: The Fallen i Hunter: The Reckoning: brak podręczników w folderze, więc ich reguły są UNKNOWN.
