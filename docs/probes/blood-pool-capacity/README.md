# Blood Pool: +2 do maksimum na PC

**Wynik: 4/4 scenariusze przeszły w Foundry 14.371.** Baza: JohanFalt/Foundry_WoD20 `10e5a31a756e9ad267c5e1cc2d7db12fe568e302` (7.7.0). Dwie jednorazowe kopie świata: pierwsza na czystej bazie, druga z [patchem sondy](prototype.patch). Wampir PC, pokolenie 13, modyfikator pokolenia 0. Aktywność premii symulowała zapisana flaga aktora. Patch był stosowany do tymczasowego systemu. Gałąź zawiera wyłącznie dowody, test i patch w katalogu dokumentacji.

## Odczyty z działającej karty

W każdym kroku porównano zaznaczone pola, liczbę dostępnych pól i napis „per turn” z mapą aktora i surowymi polami osadzonego Itemu. Wszystkie trzy odczyty były zgodne. Kolejność wartości w [wynikach prototypu](prototype.jsonl) i [kontroli upstreamu](base.jsonl): aktualna krew, maksimum, punkty na turę.

| Czynność na prototypie | Wynik |
|---|---|
| Start 3/10, włączenie premii, trzy przeliczenia aktora i odświeżenie strony | 3/12 po każdym przeliczeniu i po otwarciu karty po F5 |
| Nakarmienie, próba przekroczenia toru, wydanie jednego punktu | 12/12. Na karcie nie ma trzynastego pola. Ponowne kliknięcie dwunastego pozostawiło 12/12. Kliknięcie jedenastego dało 11/12. |
| Wyłączenie premii powyżej bazowej pojemności, F5 i ponowne włączenie | 10/10 przed i po F5, następnie 10/12 |
| Wyłączenie premii przy 7/12 | 7/10, również po F5 |

Na czystej bazie kliknięcie dziesiątego pola nakarmiło postać z 3/10 do 10/10. Kliknięcie siódmego dało 7/10 w jednej akcji przy wyświetlanym limicie 1. Ten ręczny tor nie egzekwuje budżetu wydatków w turze. Również opis Augment Attributes zaleca ręczne rozliczanie krwi. Na prototypie limit przez cały czas wynosił 1.

## Skąd pochodzi maksimum

- Przygotowanie PC kopiuje Advantage do mapy aktora. Dla Blood Pool wywołuje `_applyGenerationToBloodPool`. Ta metoda pobiera z tabeli efektywnego pokolenia zarówno bazowe maksimum, jak i oddzielny limit na turę. Synchronizuje mapę i kolejkuje zapis osadzonego Itemu. [Kopiowanie](https://github.com/JohanFalt/Foundry_WoD20/blob/10e5a31a756e9ad267c5e1cc2d7db12fe568e302/module/actor/data/wod-actor-base.js#L266) · [Pojemność i zapis](https://github.com/JohanFalt/Foundry_WoD20/blob/10e5a31a756e9ad267c5e1cc2d7db12fe568e302/module/actor/data/wod-actor-base.js#L1140)
- Karta buduje listę Advantages z osadzonych Itemów. Liczba kwadratów to `system.max`, zaznaczenie wynika z `system.temporary`, podpis na turę pochodzi z `system.perturn`. Karmienie i ręczne wydawanie korzystają z tych samych klikalnych kwadratów. Obsługa kliknięcia zapisuje w Itemie wartość wskazaną indeksem, bez ponownego odczytu maksimum ani rozliczania tury. [Kontekst karty](https://github.com/JohanFalt/Foundry_WoD20/blob/10e5a31a756e9ad267c5e1cc2d7db12fe568e302/module/actor/template/pc-actor-sheet.js#L1283) · [Kwadraty](https://github.com/JohanFalt/Foundry_WoD20/blob/10e5a31a756e9ad267c5e1cc2d7db12fe568e302/module/handlebars.js#L466) · [Kliknięcie i zapis](https://github.com/JohanFalt/Foundry_WoD20/blob/10e5a31a756e9ad267c5e1cc2d7db12fe568e302/module/scripts/action-helpers.js#L938)
- **Rekomendacja:** w tej samej metodzie przygotowania Blood Pool wyliczać pojemność od nowa z tabeli pokolenia i aktywnej premii. Przy przepełnieniu ustawić aktualną krew na nowe maksimum w tej samej aktualizacji Itemu. Nie dodawać +2 do poprzedniego maksimum Itemu. Na czystej bazie istniejący warunek pomija przepełnienie, jeśli zapisane maksimum i limit są już zgodne z pokoleniem. Sonda Node wykazała, że wejściowe 11/10 pozostaje wtedy 11/10. Prototyp sprawdza również samą wartość aktualną i koryguje ją do 10/10. Powtórne przygotowanie poprawnego stanu nie kolejkuje następnego zapisu Blood Pool.

## Powtórzenie

- **Node:** [prepare.test.mjs](prepare.test.mjs). W repozytorium: `node --test docs/probes/blood-pool-capacity/prepare.test.mjs`. W odizolowanej kopii po zastosowaniu `git apply docs/probes/blood-pool-capacity/prototype.patch`: ta sama komenda z `PROBE_CAPACITY=1`. Oba przebiegi PASS. Na końcowym prototypie pełne `npm test`: 667/667 PASS, osobna sonda poza licznikiem. W pierwszej wersji prototypu wysyłanie tylko zmienionych pól naruszyło istniejący test kształtu aktualizacji. Końcowy patch zachowuje dotychczasowe pola zapisu.
- **Foundry:** [browser.cjs](browser.cjs) używa Playwright i rzeczywistych kliknięć na karcie. Uruchom w jednorazowej kopii świata wod20-831-acceptance z kontem Gamemaster i testowym wampirem PC: `node browser.cjs PATH_TO_FOUNDRY_SOCKET base` albo `prototype`, zależnie od serwowanej wersji. Podaj przez środowisko `QA_CHROME`, `QA_PLAYWRIGHT`, `QA_PASSWORD_FILE`. W obu przebiegach porównano przez HTTP manifest, moduł aktora, helper karty i obsługę kliknięć z plikami wdrożonej kopii. Edytory Bonusów, wielu równoczesnych klientów i automatyczne rozliczanie tur pozostają poza próbą.
