# Blood Pool PC: recenzja końcowa 2b1891f i wariant dwóch znaczników (Moros, 2026-12-23)

1. **`2b1891f` z obecnymi znacznikami: GOTOWE.** Obie luki z poprzedniej recenzji są zamknięte. Jedno wąskie ryzyko zostaje i nie blokuje.
2. **Dwa znaczniki: JESZCZE NIE.** Włączyć po jednym przebiegu `run-combined.sh` na Foundry 14.371. `token.patch` nie nadaje się do bezpośredniego połączenia, dlatego powstał osobny kandydat `97ee20b`.

| Co | SHA |
|---|---|
| Oceniany commit | `2b1891f56a70021e31ed2eb22ccbec46eb0f38e6`, jedyny rodzic `3a2041988d965621cc2817b4010cee4ec43ae05d` |
| Kandydat łączony, gałąź `review/blood-pool-two-markers` | `97ee20b43591e9e82a23544c0674270d653996ee`, jedyny rodzic `2b1891f` |

Foundry: **niepowtórzone**, sesja nie ma dostępu do VPS. Wyniki Foundry i ręczny odbiór znam z relacji Mandora, dzienników nie widziałem na forku. Własne próby to `npm test` i model Node z prawdziwym kodem systemu (`node/`).

## Werdykt 1: 2b1891f

- **Potwierdzenie paczki** (`module/scripts/blood-pool.js:48-52` i `87-97`). Każda operacja jest sprawdzana na swojej pozycji w odpowiedzi, po wszystkich id i typie dokumentu. Własny znacznik obok nieudanej operacji kończy się wyjątkiem.
- **Lista premii** (`blood-pool.js:17-23` i `139-141`). Każda zmiana listy, która przed zmianą lub po niej zawiera premię krwi, dostaje rewizję tej premii. Spóźniona edycja innego wpisu jest porzucana.
- **Usunięcie nieaktywnego Bonusu** także podnosi rewizję, więc równoległe włączenie trafia na konflikt.
- `npm test`: 674/674. Model: 13/14 prób PASS i 0 błędów na 1500 przeplotów. Jedyny FAIL jest oczekiwany: ręczne usunięcie znaczników dopuszcza starą paczkę.

**Nie blokuje: lustrzany przypadek.** Gracz edytuje listę bez premii krwi, a w tym samym czasie MG dodaje do niej pierwszą taką premię. Zapis gracza idzie zwykłą drogą i kasuje nowy wpis. W modelu zostaje 10/12 bez premii do następnego zapisu krwi, który liczy maksimum od nowa. Wydana krew nie wraca. Poprawka: objąć rewizją każdą edycję bonuslist na PC z pulą krwi.

Komunikat o odmowie nadal jest tylko wyjątkiem, bez ui.notifications.

## Werdykt 2: dwa znaczniki

**Co dowodzi próba 1b.** Serwer nie zapisał nic z paczki, w której zabrakło usuwanego ActiveEffect, a klient nie zachował proponowanego 10/10. To brakująca wcześniej gwarancja dla spóźnionej paczki. Nie obejmuje poprawionego kodu po konflikcie ani przejścia ze starego protokołu.

**Dlaczego nie sam `token.patch`:**
- Nie nakłada się na `2b1891f`, jeden z trzech fragmentów jest odrzucany.
- Przy zwykłym konflikcie odpowiedź zawiera własny nowy znacznik jako propozycję. `2b1891f` rzuca wtedy wyjątek, zamiast ponowić. W modelu takie połączenie kończy równoległy wydatek i zdjęcie premii na 10/10 zamiast 8/10.
- Bierze stare znaczniki za bieżący i nie zajmuje następnego id starego protokołu. W modelu stara paczka przechodzi po przejściu: 12/12 zmienia się na 3/12.

**Co robi `97ee20b`:**
- Sukces to komplet potwierdzeń. W innym razie kod czeka na znacznik innego klienta i ponawia albo zgłasza błąd.
- Pierwszy zapis zajmuje następne id starego protokołu jako trwałą blokadę. Pole `revision` zostaje zamrożone, nowe zapisy liczy `serial`. Stara paczka i nadal otwarty stary klient zawsze trafiają na zajęte id.
- Stare znaczniki zostają, bo każdy blokuje paczkę o swoim numerze. Nowa pula ma dokładnie 2 znaczniki, a pula z N zapisami historii stale N+2.

| Próba w modelu, 97ee20b | Wynik |
|---|---|
| Spóźniona pierwsza paczka | odrzucona, 12/12, 2 znaczniki |
| Spóźniona paczka ze zużytym znacznikiem, wydatek i zdjęcie | odrzucona, 12/12 i aktywne +2, 2 znaczniki |
| Dwie paczki z tego samego znacznika, obie kolejności | na wspólnym numerze jedna zatwierdzona i jedna odrzucona, po ponowieniu 8/10 |
| Po konflikcie właściciel bez MG, seria ponad 60 zapisów | wszystkie przyjęte, 2 znaczniki |
| Przejście: stara paczka przy historii 0 i 3 zapisów | odrzucona, 12/12, znaczniki 2 i 5 |
| Przejście: stary kod nadal otwarty u gracza | nic nie zapisuje, dostaje błąd |
| 1500 losowych przeplotów | 0 błędów |
| `npm test` | 675/675 (dwa testy dostosowane do nowego znacznika, jeden nowy) |

Granice: ręczne usunięcie bieżącego znacznika blokuje zapisy tej puli, a usunięcie blokady otwiera drogę starej pierwszej paczce. Import starego eksportu może przywrócić dawny znacznik. Lustrzany przypadek z werdyktu 1 dotyczy też tego kandydata.

## Rozstrzygająca próba dla Codexa

```
docs/probes/blood-pool-markers/run-combined.sh
```

Skrypt potrzebuje w lokalnym repo obu commitów, `97ee20b` i `2b1891f`. Wszystkie cztery przypadki mają przejść, wynik trafia do `combined.json`:

1. `upgrade`: trzy zapisy starego protokołu, jego czwarta paczka czeka, nowy kod zapisuje 5, 9 i 10. Po zwolnieniu i F5 surowe 10/10 i 5 znaczników.
2. `same-token-GM-first` i `same-token-owner-first`: dwie gotowe paczki usuwają ten sam znacznik. Pierwszy klient wysyła raz, drugi dwa razy, wynik po F5 to 8/10, bez premii, 2 znaczniki.
3. `owner-after-conflict`: MG wychodzi, właściciel wydaje, karmi, włącza i zdejmuje premię. Po F5 10/10 i 2 znaczniki.

Skrypty mają sprawdzoną tylko składnię. Cztery razy PASS oznacza zgodę na włączenie `97ee20b`. Każdy FAIL oznacza pozostanie przy `2b1891f`.
