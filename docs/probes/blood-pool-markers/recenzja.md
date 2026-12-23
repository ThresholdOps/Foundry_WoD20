# Blood Pool PC: recenzja kandydata 3a204198 (Moros, 2026-12-23)

**Werdykt: WYMAGA ZMIANY.** Sam mechanizm rewizji jest dobry i w modelu spełnia kontrakt. Dwie luki trzeba zamknąć: niepełne potwierdzenie paczki i edycję listy premii poza rewizją.

**Znaczniki:** można je ograniczyć do dwóch na pulę, ale pod jednym warunkiem, którego jeszcze nie zmierzono. Foundry 14.371 musi odrzucić całą paczkę, gdy zawiera ona usunięcie nieistniejącego ActiveEffect. Do czasu pomiaru zostawić obecne znaczniki.

- Kandydat: `3a2041988d965621cc2817b4010cee4ec43ae05d`, jedyny rodzic i baza: `10e5a31a756e9ad267c5e1cc2d7db12fe568e302`. Oba SHA zgodne z forkiem.
- Foundry: **niepowtórzone**, sesja nie ma dostępu do VPS. Dziennika Codexa dla tego SHA nie znalazłem na forku.
- Node: `npm test` 671/671 oraz model serwera i dwóch klientów z prawdziwym kodem systemu (`node/`). Model nie jest Foundry.

## Ścieżki do surowego Itemu

| Ścieżka | Kontrola rewizji |
|---|---|
| Klik toru (wydatek, karmienie): OnDotCounterChange, item.update | tak, WoDItem.updateDocuments |
| Włączenie i zdjęcie premii: OnItemActive | tak; późniejszy actor.update przechodzi przez sheetChanges |
| Utworzenie i usunięcie Itemu z premią, synchronizacja z `_setItems` | tak |
| Zmiana pokolenia przyciskiem lub w Bio: actor.update | tak, writeGeneration |
| Przygotowanie danych i F5 | nic nie zapisują |
| Edycja innej premii na liście tego samego Itemu | **nie**, patrz ustalenie 2 |
| Actor.updateDocuments, obcy modifyBatch, import, `diff:false` | nie; po zmianie pokolenia tą drogą maksimum zostaje stare, bo przygotowanie danych już go nie naprawia |

W kodzie WoD20 nie znalazłem zwykłego użycia ostatniego wiersza dla pokolenia PC. Dotyczy makr, modułów i importu.
Kod nie wymaga MG: zapis wysyła klient właściciela. Uprawnienie właściciela do tworzenia ActiveEffect na Itemie trzeba potwierdzić w Foundry. Niezlinkowane tokeny PC są niesprawdzone.

## Ustalenia

1. **Potwierdzenie sprawdza tylko znacznik** (`module/scripts/blood-pool.js:69-73`). Własny nonce w odpowiedzi dobrze odróżnia swój zapis od cudzego. Nie dowodzi jednak, że przeszły pozostałe operacje. Przykład: gracz włącza nieaktywny Bonus, który MG właśnie usunął. Usunięcie nieaktywnego Bonusu nie podnosi rewizji, więc znacznik nie koliduje, a zawodzi tylko aktualizacja Bonusu. Przy mieszanej odpowiedzi kod zwraca `[]` bez błędu, choć nic nie zapisano. Poprawka: wymagać potwierdzenia wszystkich wysłanych id. Jest w `token.patch`.
2. **Lista premii może ominąć rewizję** (`blood-pool.js:115-126`). Gdy suma premii krwi się nie zmienia, zapis idzie zwykłą drogą z całą tablicą bonuslist. Spóźniona edycja premii do zdrowia przywraca wtedy aktywną premię krwi. Wynik modelu: premia aktywna, a pula 10/10 aż do następnego zapisu krwi. Poprawka: traktować każdą zmianę listy zawierającej premię krwi jako zmianę tej premii.
3. **Odmowa jest niewidoczna.** Zastąpione polecenie zwraca `[]`, a błędy z linii 80 i 83 są tylko wyjątkiem. Plik nie wywołuje ui.notifications.
4. **Brakuje testów** udanego zapisu, ponowienia po konflikcie i zmiany pokolenia. Obecny test sprawdza tylko konflikt, po którym polecenie jest porzucane.

## Kiedy wolno ponowić zdjęcie premii

Obecna reguła jest właściwa: ponowić po konflikcie tylko wtedy, gdy rewizja tej samej premii się nie zmieniła. Równoległy wydatek pozwala ponowić, a cykl zdjęcie i ponowne włączenie unieważnia stare polecenie. Karmienie samo nie unieważnia zdjęcia premii, więc 12/12 przechodzi wtedy na 10/10. To zgodne z kontraktem, bo zdjęcie nadal obowiązuje.

**Warunek:** po konflikcie klient nie może nałożyć lokalnie proponowanych danych. Gdyby Foundry to robiło, własna propozycja wyglądałaby jak nowsza rewizja i polecenie by zniknęło. W modelu z takim założeniem padają wszystkie cztery próby równoległe. Pomiar 8/10 w obu kolejnościach na żywym Foundry rozstrzyga ten punkt.

## Wyniki modelu Node

| Próba | 3a204198 | wariant z dwoma znacznikami |
|---|---|---|
| 3/10, +2, 12/12, 11/12, zdjęcie 10/10, włączenie 10/12 | PASS | PASS |
| Wydatek 8 i zdjęcie, obie kolejności, gracz i MG | 4/4 PASS | 4/4 PASS |
| 1500 losowych przeplotów | 0 błędów | 0 błędów |
| Spóźnione zdjęcie po ponownym +2 i karmieniu | 12/12 | 12/12 |
| To samo po usunięciu starych znaczników | **10/10, FAIL** | 12/12 |
| Spóźniona pierwsza paczka puli | 12/12 | 12/12 |
| Pokolenie i wydatek bez MG | PASS | PASS |
| Znaczniki po 40 zapisach | 40 | 2 |
| Bonus usunięty podczas włączania, odpowiedź mieszana | FAIL, brak błędu | PASS, błąd |
| Spóźniona edycja innej premii na liście | FAIL | FAIL, poza zakresem łatki |
| Serwer pomija usunięcie brakującego id | nie dotyczy | **FAIL, stare paczki przechodzą** |

## Znaczniki

- **Przyrost:** jeden ActiveEffect na każdy zatwierdzony zapis krwi, premii lub pokolenia. Konflikt i klik bez zmiany nie dodają nic.
- **Miejsce:** `effects` osadzonego Itemu Blood Pool, więc trafiają też do eksportu i kopii aktora.
- **Co zatrzymuje stary zapis:** wyłącznie zajęte id `BloodRev…` razem z niepodzielnością paczki. Dokumentacja [modifyBatch](https://foundryvtt.com/api/v14/functions/foundry.documents.modifyBatch.html) mówi, że wyjątek w jednej operacji anuluje całą paczkę. Pole revision niczego na serwerze nie blokuje.
- **Usunięcie znacznika:** stara paczka z `keepId:true` tworzy go ponownie i przechodzi. Dlatego retencja według wieku lub liczby nie jest bezpieczna.

### Najmniejsze ograniczenie: `token.patch`

Każda paczka usuwa bieżący znacznik i tworzy następny z losowym id. Stara paczka żąda usunięcia znacznika, którego już nie ma, a jego id nigdy nie wraca. Pierwsza paczka nie ma czego usunąć, więc tworzy stały znacznik startowy, którego nie wolno sprzątać. Razem dwa znaczniki.

Granice:
- Brakująca gwarancja: serwer musi uznać usunięcie nieistniejącego id za błąd całej paczki. Dokumentacja nie mówi tego wprost.
- Ręczne usunięcie bieżącego znacznika blokuje dalsze zapisy puli, bo zostaje sam znacznik startowy.
- Import starego eksportu może przywrócić dawny znacznik, a z nim ważność paczki wstrzymanej od tamtej chwili. Podobną granicę ma obecny kandydat.
- Z łatką `npm test` daje 670/671. Pada test, który ma wpisany stary sposób nadawania id.

### Koszt pozostawienia

Szacunek z syntetycznego znacznika o kształcie zbliżonym do V14, około 0,64 KB w JSON: 1000 zapisów to około 640 KB na postać i 3 ms na jedną kopię Itemu w Node, 5000 zapisów to około 3,2 MB i 14 ms. Kopia powstaje przy każdym przygotowaniu aktora (`wod-actor-base.js:272`) i w wielu akcjach karty. Na krótko jest to do przyjęcia, na wieloletnią kampanię nie.

## Przypadki dla Foundry 14.371

```
docs/probes/blood-pool-markers/run.sh candidate
docs/probes/blood-pool-markers/run.sh token
```

1. Gotowa paczka gracza czeka przed wysyłką, MG zatwierdza nowsze operacje, znaczniki są sprzątane, paczka rusza. Surowe 12/12 ma przetrwać odpowiedź i F5. Wariant 1a wstrzymuje pierwszą paczkę puli, 1b zdjęcie premii na puli z historią.
2. Bez aktywnego MG właściciel wydaje krew do 8 i zdejmuje premię. Po F5 ma być 8/10.

Tryb candidate usuwa znaczniki ręcznie i powinien nie przejść 1a i 1b, a przejść 2. To kontrola, że próba wykrywa błąd. Tryb token powinien przejść wszystko. Skrypt kończy się błędem, jeśli wynik jest inny albo paczki nie udało się wstrzymać. Pełne odpowiedzi serwera są w `candidate.json` i `token.json`. Skrypty mają sprawdzoną tylko składnię.
