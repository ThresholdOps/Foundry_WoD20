# Niezależna recenzja poprawki #1540 — Hunter Virtue rolls

**Werdykt: REWORK.** Poprawka usuwa defekt #1540 w badanych ścieżkach Foundry V14. Przed PR-em do poprawy pozostaje jeden test regresji. Pełny zestaw przepuszcza mutację, która nadpisuje źródłowy `roll`. W ocenianym kodzie produkcyjnym takiego zapisu nie znalazłem.

## Zakres recenzji

GitHub wskazywał `758f3b5f823cd0cb6489428c40d3f5d476699e1a` jako aktualny wierzchołek `ThresholdOps/Foundry_WoD20:fix/1540-hunter-virtue-rolls`. Jego bezpośrednim rodzicem jest wskazana baza `fc15340ee24fddd1102cb1d3bc05df201f0b801c`. Pełny diff obejmuje jeden commit, dwa pliki produkcyjne i jeden testowy, łącznie `+157/−2`. Recenzję i mutacje wykonałem w osobnej kopii utworzonej z obiektów Git. Po przywróceniu mutacji oba oceniane drzewa były czyste. [Zgłoszenie #1540](https://github.com/JohanFalt/Foundry_WoD20/issues/1540) · [Oceniany commit](https://github.com/ThresholdOps/Foundry_WoD20/commit/758f3b5f823cd0cb6489428c40d3f5d476699e1a)

## Do naprawy przed PR

1. **Atrapa Itemu przepuszcza zapis do `_source` — T-1 i T-9.** `toObject()` klonuje prywatny `raw`, ale ani Item, ani jego model systemowy nie udostępniają `_source`. Dodałem w izolacji zapis `this._source.roll = this.roll` pod warunkiem, że Cnota podlega poprawce i `_source` istnieje. Wszystkie sześć nowych przypadków oraz pełny `npm test` nadal przeszły. Po udostępnieniu `raw` jako `item._source` i `raw.system` jako `item.system._source` czysty SHA przeszedł 6/6, a identyczna mutacja obaliła cztery przypadki na porównaniu źródłowego `4` z oczekiwanym `1`. **Wystarczająca poprawka** to powiązać atrapę z tym samym źródłem, które klonuje `toObject()`, i sprawdzić `item._source.system.roll` po przygotowaniu. [Atrapa w ocenianym SHA](https://github.com/ThresholdOps/Foundry_WoD20/blob/758f3b5f823cd0cb6489428c40d3f5d476699e1a/tests/hunter-virtue-rolls.test.mjs#L39)

## Mechanizm i dowody z Foundry

W Foundry 14.371 po zaakceptowaniu edycji osadzonego Itemu klient stosuje zmianę źródłową i resetuje aktora. Podczas przygotowania osadzonych dokumentów `AdvantageDataModel.prepareDerivedData()` przypisuje `this.roll = this.permanent`. Warunek wymaga rodzica typu `PC`, grupy `huntervirtue`, jednego z ID `mercy`, `vision`, `zeal` oraz dokładnie `useroll === false`. Następnie `WoDActor.prepareData()` uruchamia asynchroniczne `_prepareCharacterData()`. Po `await _setAbilityMaxValue()` metoda buduje mapę z `adv.toObject()` i dla kwalifikującej się Cnoty kopiuje do niej `roll` z żywego Itemu. Obie ścieżki dialogowe PC odczytują żywy Advantage. Zero przechodzi przez przypisanie bez wartości zastępczej. [Model Advantage](https://github.com/ThresholdOps/Foundry_WoD20/blob/758f3b5f823cd0cb6489428c40d3f5d476699e1a/module/items/datamodel/advantage-item-datamodel.js#L50) · [Budowa mapy](https://github.com/ThresholdOps/Foundry_WoD20/blob/758f3b5f823cd0cb6489428c40d3f5d476699e1a/module/actor/data/wod-actor-base.js#L264)

Przeanalizowałem dostarczone przebiegi i niezależnie porównałem **wszystkie 10 raportowanych wiadomości** z kopiami baz czatu. Zgadzały się ID wiadomości, autor, aktor i wynik każdej kości. Zachowane odpowiedzi HTTP dla pięciu plików, w tym obu zmienionych produkcyjnie, odpowiadały bajtowo właściwym rewizjom.

| Scenariusz | Wynik |
|---|---|
| GM po przeładowaniu, Zeal 4 | Baza dawała 4d10 za Wits + Zeal i 1d10 za Other Trait. Poprawka daje odpowiednio **7d10 i 4d10**. |
| Player Owner po F5, rola 1, uprawnienie 3 | Wits + Mercy **6d10**, Wits + Vision **6d10**, Wits + Zeal **7d10**, Other Trait Zeal **4d10**. |
| Kropki w otwartym arkuszu | GM wykonał kliknięcia **4 → 1 → 0 → 4**. Przy zerze Item i mapa na obu klientach pokazały `0` przed F5 i po nim. Player Owner rzucił **3d10** przy zerze i **7d10** po przywróceniu czwórki i F5. |
| GM i Observer, rola Observera 1, uprawnienie 2 | Po otwarciu, F5 i zmianach GM obaj widzieli identyczne wartości Itemu i mapy. Przy początkowych ocenach było to **3/3/4** dla Mercy/Vision/Zeal. Źródłowy `roll` wynosił `1` we wszystkich migawkach. |

**Zapisy i uprawnienia.** W bazie i poprawce powiązałem po ID te same trzy operacje dla aktora `4aad5c43f7a9e579`. Przy ładowaniu, otwieraniu, przeładowaniu i rzutach kontrolnych monitor nie zarejestrował żadnej próby aktualizacji jego osadzonych Itemów. Dwie edycje GM dotyczyły Zeal `b76c8bec389dada4`. Na wejściu do backendu pełny dokument zawierał m.in. `system.roll` i `system.settings.useroll`, ale na serwer wysłano wyłącznie `system.permanent`. Obie operacje dostały `ack` i zakończyły się aktualizacją tego samego ID. Observer wysłał jedynie `flags.world.qa1540Probe` dla kontrolnego Other Trait `8ce5b32512b6fdef`. Serwer odmówił z powodu uprawnień, co potwierdza również dziennik serwera. W osobnym przebiegu Player Owner wszystkie trzy zapisy kropek wysłał GM, każdy wyłącznie z `system.permanent` i każdy z `ack`.

## Niezależne testy i mutacje

Na Node `24.22.2` pełny `npm test` zakończył się kodem **0** na obu rewizjach. Runner raportował 33 i 34 pliki. Osobne uruchomienie każdego pliku z reporterem TAP potwierdziło **448/448 na bazie** i **454/454 na SHA**. Nowy plik testowy przeniesiony bez zmian na bazę dał **2/6**, kod **1**, a na SHA **6/6**, kod **0**. Osobno uruchomiłem samą ścieżkę `DialogRoll`/`OtherTrait`, żeby wcześniejsza asercja na Itemie nie przesłoniła wyniku rzutu. Dla każdej z trzech Cnót baza dała `attributeValue=1` i jedną kość, a poprawka `attributeValue=4` i cztery kości.

| Mutacja w izolowanej kopii | Wynik sześciu nowych przypadków |
|---|---|
| Usunięcie wyliczenia `roll` z `permanent` | 4 błędy, kod 1 |
| Usunięcie kopiowania `roll` do mapy | 4 błędy, kod 1 |
| Zastąpienie zera przez `1` | 1 błąd, kod 1 |
| Osobne usunięcie ograniczenia PC, grupy, ID albo `useroll=false` | Każda z czterech mutacji dała 1 błąd, kod 1 |
| Włączenie `useroll` na żywym Itemie | 5 błędów, kod 1 |
| Wywołanie `Item.update` z `system.roll` | 5 błędów, kod 1 |
| Nadpisanie dostępnego `_source.roll` | **0 błędów, kod 0**. Po powiązaniu źródła w atrapie **4 błędy, kod 1** |

## Zgodność z kontraktem

| Kryteria | Ocena |
|---|---|
| A-1, A-2, A-5, A-6 | Spełnione w kodzie i migawkach Foundry. Potwierdzone Item, mapa po przygotowaniu, zero, powrót do 4 oraz F5. |
| A-3, A-4, A-10 | Spełnione. Node obejmuje trzy Cnoty w obu slotach Edge i jako `dice1` Other Trait. Foundry potwierdza trzy kombinacje Wits + Cnota oraz Other Trait Zeal. |
| A-7, A-9, A-11 | Spełnione dla badanego PC. Potwierdzenie obejmuje pola operacji, odpowiedzi serwera, rzuty GM i Player Owner oraz zgodność równoczesnych klientów GM i Observer. |
| A-8 | Spełnione w zakresie kodu i testów Node. Sprawdziłem legacy Hunter, Conscience/Self-Control/Courage, obce ID i grupę, `useroll=true`, brak rodzica PC dla Itemów katalogowych i kompendialnych, obie listy wyboru oraz `rollAdvantage("zeal") === false`. |
| T-1, T-9 | **Częściowe pokrycie regresyjne.** Wyliczenia, odtworzenie defektu na bazie i zgodność klientów są potwierdzone. Ochrona `_source` w atrapie wymaga poprawki opisanej w ustaleniu 1. |
| T-2, T-3, T-4, T-5 | Spełnione. Macierz predykatu, ponowne przygotowanie zera, odrębna kopia `toObject()`, kopiowanie do mapy i kontrola wywołań zapisu przeszły. |
| T-6, T-7, T-8 | Spełnione. Potwierdzone produkcyjne dialogi i liczenie kości, kontrola legacy, zielony pełny zestaw oraz odtworzenie jednokościowego Other Trait na bazie. |

## Artefakty lokalne recenzji

| Materiał | Katalog na stanowisku recenzji | Pliki |
|---|---|---|
| Pomiar bazowy | `/mnt/sdb/foundry-wod20/diagnosis-hunter-virtues/a7-a11/run.LFLtR0` | `report.json`, `events.jsonl`, `server-matches.json` |
| Poprawka, GM i Observer | `/mnt/sdb/foundry-wod20/acceptance-1540/diagnosis-hunter-virtues/a7-a11/run.StePkM` | `report.json`, `events.jsonl`, `server-matches.json` |
| Poprawka, GM i Player Owner | `/mnt/sdb/foundry-wod20/acceptance-1540/diagnosis-hunter-virtues/a7-a11/player.cXsJ8Z` | `report.json`, `events.jsonl` |
| Niezależne testy i próba mutacyjna | `/tmp/review-1540.xbS2kyIP` | `base-cases.tap`, `head-cases.tap`, `red-direct.log`, `mutation-review1540-source.mjs.log` |

**Ograniczenie recenzji.** Dowody runtime pochodzą z zachowanych sesji Foundry 14.371. Samodzielnie zweryfikowałem ich raporty, zdarzenia i zapisane rzuty. Nie uruchamiałem nowej sesji ani nie przełączałem świata. Jedyną poprawką blokującą PR jest uwiarygodnienie `_source` w teście.
