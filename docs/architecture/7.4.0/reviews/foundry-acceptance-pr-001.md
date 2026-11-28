# PR-001 — ręczny odbiór w Foundry V14 (TEST-010)

Cel: potwierdzić w prawdziwym Foundry, że wymiana Splata na `fix/splat-replacement` (`2ebef8e`) kończy się pełną instalacją, także gdy pak źródłowy jest niedostępny, i że anulowanie niczego nie zmienia. Czas: ok. 20 minut. Wynik wpisz w tabeli na końcu.

## Przygotowanie (raz)
1. **Kopia świata.** W menu Setup zrób kopię świata testowego albo nowy świat na systemie WoD20. Nie testuj na kampanii.
2. **Kod z forka.** Zrób kopię zapasową katalogu `Data/systems/worldofdarkness`. Podmień jego zawartość na gałąź `fix/splat-replacement` z `ThresholdOps/Foundry_WoD20` (np. `git clone -b fix/splat-replacement …` albo ZIP gałęzi). Uruchom Foundry i sprawdź w Setup, że system ma wersję 7.4.0.
3. **Aktor.** Utwórz aktora PC „PR001-test”. Upuść na niego Splat **Vampire [modern]** z compendium Splats. Dodaj mu jeden zwykły Item (np. broń) i zanotuj liczbę Itemów (karta albo konsola: `game.actors.getName("PR001-test").items.size`).
4. **Kopia aktora.** Prawy klik na aktorze → Duplicate. Każdy scenariusz wykonuj na świeżym duplikacie, nie na oryginale.
5. Otwórz konsolę przeglądarki (F12) przed każdym scenariuszem.

## Scenariusz A — zwykła wymiana (Vampire → Werewolf)
1. Na duplikat upuść **Werewolf [modern]** z compendium Splats. Potwierdź okno zamiany.
2. **Oczekiwane:** brak błędów w konsoli; na aktorze jest dokładnie jeden Splat (Werewolf); broń została; karta ma wygląd wilkołaka; `actor.system.settings.splat === "werewolf"`; są przewagi Rage/Gnosis i formy.
3. Kontrola: `const a = game.actors.getName("<duplikat>"); a.items.filter(i => i.type === "Splat").map(i => i.name); a.system.settings.splat`

## Scenariusz B — anulowanie
1. Na nowy duplikat upuść Werewolf i w oknie wybierz **No**.
2. **Oczekiwane:** aktor bez zmian: Splat Vampire, ta sama liczba Itemów, `settings.splat === "vampire"`.

## Scenariusz C — niedostępny pak (ADV-001)
1. Utwórz compendium świata typu Item, np. „PR001 source”, i włóż do niego jedną nową Ability, np. „Test Talent” (id `testtalent`).
2. Zaimportuj Splat Werewolf do świata (prawy klik w compendium → Import), otwórz go i dodaj do niego Ability „Test Talent” **z tego compendium**. Jeśli karta Splata tego nie przyjmuje, zrób to w konsoli:
   ```js
   const s = game.items.getName("Werewolf [modern]");
   const src = (await game.packs.find(p => p.title === "PR001 source").getDocuments())[0];
   const copy = src.toObject(); copy.uuid = src.uuid;
   await s.update({ "system.abilities": [...s.system.abilities, copy] });
   ```
3. **Usuń compendium „PR001 source”**. Splat w świecie wskazuje teraz na pak, którego nie ma.
4. Na nowy duplikat upuść ten Splat z katalogu Items i potwierdź.
5. **Oczekiwane na `2ebef8e`:** w konsoli ostrzeżenie `WoD | Installing Splat | Compendium world.… not found.` i żadnego wyjątku; instalacja kończy się jak w A; jest Ability „Test Talent” (z kopii w Splacie); broń została.
6. **Kontrola negatywna (opcjonalna):** ten sam krok na `16c817a` daje `TypeError` przy `getDocuments`, stary Splat i puste Ability są już usunięte, a nowy się nie instaluje. To jest błąd, który `2ebef8e` naprawia.

## Wynik

**2026-11-28 · FIXES REQUIRED.** Foundry VTT 14.370, WoD20 7.4.0, GM, nowy świat `pr001-splat-acceptance`. W czasie odbioru serwer udostępniał `module/scripts/drop-helpers.js` o identyfikatorze Git blob `c81f1df3088e79345acb584a3755a9f3dd125543`, zgodnym z [badanym commitem forka](https://github.com/ThresholdOps/Foundry_WoD20/commit/2ebef8ef9d8feded9f6238b74029eca9525e3054).

Po pierwszej instalacji **Vampire [modern]** nowy PC miał 36 Itemów, ustawienie `settings.splat = "vampire"` i **0 osadzonych Itemów typu `Splat`**. Po dodaniu zwykłego przedmiotu kontrolnego powstały trzy osobne duplikaty po 37 Itemów każdy.

| Scenariusz | PASS / FAIL | Wynik w Foundry |
| --- | --- | --- |
| A — wymiana | **FAIL** | 37 → 48 Itemów. Werewolf zainstalował się bez dialogu. Karta i ustawienia przeszły na `werewolf`, pojawiły się Rage, Gnosis i pięć form od Homid do Lupus. Przedmiot kontrolny zachował ID. Na aktorze było 0 Splatów, oczekiwano 1 Werewolf. |
| B — anulowanie | **FAIL** | Przycisk „No” się nie pojawił. Upuszczenie od razu zmieniło `vampire` na `werewolf` i liczbę Itemów z 37 na 48. |
| C — niedostępny pak | **FAIL** dla całego scenariusza, **PASS** dla odzyskania Ability | 37 → 49 Itemów. Po usunięciu paku i sprawdzeniu, że w katalogu Items świata nie ma pasującej Ability, aktor otrzymał dokładnie jeden `Test Talent` (`testtalent`) z kopii w Splacie. Instalacja zakończyła się bez wyjątku. Został przedmiot kontrolny, pojawiły się Rage, Gnosis i pięć form. Jak w A, brakowało dialogu i osadzonego Splata Werewolf. |

W C zapisany UUID wskazywał na `Compendium.world.pr001-source.Item.fqxk2XuoVKLTyb8A`. Foundry wypisało oczekiwane ostrzeżenie `WoD | Installing Splat | Compendium world.pr001-source not found.`

**Próby kontrolne z istniejącym Splatem.** Do trzech kolejnych duplikatów dodano po jednym dokumencie `Splat` Vampire, a karty odblokowano w interfejsie. Każda próba zaczynała się od 38 Itemów. Tym razem Foundry wyświetliło dialog wymiany we wszystkich trzech przypadkach.

| Próba | Wybór w dialogu | Stan po operacji |
| --- | --- | --- |
| A | Yes | 48 Itemów. Stary Vampire usunięty. Karta Werewolf, Rage, Gnosis, pięć form i przedmiot kontrolny obecne. Osadzonych Splatów 0. |
| B | No | 38 Itemów, ten sam Vampire i przedmiot kontrolny. Skrót SHA-256 zapisanych danych aktora wraz z Itemami przed i po anulowaniu był identyczny (`7409f9408f471bd4b3cbce45b01333707ac23006428378928363717dba341bd3`, z pominięciem metadanych `_stats`). |
| C | Yes | 49 Itemów. Po ostrzeżeniu o brakującym paku aktor otrzymał jeden `Test Talent` i zachował przedmiot kontrolny. Stary Vampire został usunięty. Osadzonych Splatów 0. |

**Metoda.** Dwie próby przeciągnięcia myszą w przeglądarce nie dostarczyły upuszczenia do karty. Do pomiarów makro GM w tym świecie przekazało dane rzeczywistego Itemu przez `DataTransfer` i `DragEvent` do `actor.sheet._onDrop(event)` na otwartej karcie. Kliknięcia „Yes” i „No” wykonano w oknach Foundry. Kompendia, aktorzy i zapisy były rzeczywiste. Po przeładowaniu świata skróty danych wszystkich sześciu duplikatów odpowiadały stanom po próbach. [Obsługa upuszczenia na karcie PC](https://github.com/ThresholdOps/Foundry_WoD20/blob/2ebef8ef9d8feded9f6238b74029eca9525e3054/module/actor/template/pc-actor-sheet.js#L791-L826).

**Wyjaśnienie w kodzie.** Dialog zależy od obecności Itemu typu `Splat`. Po udanej instalacji `DropSplatToActor` zapisuje ustawienia i zwraca `false`, więc wywołujący pomija utworzenie dokumentu samego szablonu. Taką samą wartość zwracało już oficjalne v7.4.0. [Warunek dialogu](https://github.com/ThresholdOps/Foundry_WoD20/blob/2ebef8ef9d8feded9f6238b74029eca9525e3054/module/scripts/drop-helpers.js#L550-L572) · [Wynik instalacji](https://github.com/ThresholdOps/Foundry_WoD20/blob/2ebef8ef9d8feded9f6238b74029eca9525e3054/module/scripts/drop-helpers.js#L808-L826) · [Przypisanie wyniku](https://github.com/ThresholdOps/Foundry_WoD20/blob/2ebef8ef9d8feded9f6238b74029eca9525e3054/module/scripts/drop-helpers.js#L80-L82) · [Warunek utworzenia Itemu](https://github.com/ThresholdOps/Foundry_WoD20/blob/2ebef8ef9d8feded9f6238b74029eca9525e3054/module/scripts/drop-helpers.js#L135-L137) · [Porównanie z v7.4.0](https://github.com/ThresholdOps/Foundry_WoD20/blob/32e360a6953d41685bc605ba2cc68e9998b2f9b8/module/scripts/drop-helpers.js#L809-L827).

**Stan laboratorium po odbiorze.** Zgodnie z decyzją właściciela zainstalowano oficjalne WoD20 7.4.0. Serwowany `drop-helpers.js` odpowiada wydaniu (`062e1b9e4cd2ea50f17ec5e6242dc7af28d49c30`). W Setup pozostały oba światy i migawka sprzed aktualizacji z 7.3.2. Świata `Augment Attributes R1` po aktualizacji nie uruchamiano.

Po teście przywróć katalog systemu z kopii zapasowej. Poza zakresem tego odbioru: odrzucenie zapisu przez serwer po usunięciu (RSK-018), drugi klient, aktorzy tokenowi.

## Odbiór 159facb

**PASS. PR-001 jest gotowy do zgłoszenia upstream.** 28 listopada 2026, Foundry VTT 14.370, WoD20 7.4.0, jeden klient GM w świecie `pr001-splat-acceptance`. Sprawdzono gałąź `fix/splat-replacement` na commicie [159facbd18ed33348d7cf661b4e29353065f19aa](https://github.com/ThresholdOps/Foundry_WoD20/commit/159facbd18ed33348d7cf661b4e29353065f19aa) oraz jego jedynego rodzica [2ebef8ef9d8feded9f6238b74029eca9525e3054](https://github.com/ThresholdOps/Foundry_WoD20/commit/2ebef8ef9d8feded9f6238b74029eca9525e3054). W działającym świecie oba zmienione pliki miały te same identyfikatory Git blob co kandydat. Dla `drop-helpers.js` było to `ffb0aa89e323646ab04414570a13d17a221086f7`, dla `pc-actor-sheet.js` było to `1d6f6fbfb25c322b6ee1b850ca4e302950f04f5f`. [Manifest użyty do instalacji](https://github.com/ThresholdOps/Foundry_WoD20/blob/0984bae2303c475ec17a857b8c5aa628aa1c7e3b/qa/test-010/system.json).

| Próba | Wynik | Obserwacja w Foundry |
| --- | --- | --- |
| Pierwsza instalacja | **PASS** | Świeży PC miał 0 Itemów i puste `settings.splat`. Na początkowo zablokowanej karcie Vampire zainstalował się bez pytania. Powstało 37 Itemów, w tym dokładnie jeden Splat **Vampire [modern]**. Po dodaniu zwykłego przedmiotu utworzono trzy duplikaty po 38 Itemów. |
| A — wymiana, „Yes” | **PASS** | 38 → 49 Itemów. Po potwierdzeniu pozostał dokładnie jeden Splat **Werewolf [modern]**. Karta przyjęła wygląd wilkołaka i pokazała Rage oraz Gnosis. Aktor miał formy Homid, Glabro, Crinos, Hispo i Lupus. Przedmiot kontrolny zachował ID. |
| B — anulowanie, „No” | **PASS** | 38 → 38 Itemów, ten sam osadzony Vampire, ten sam przedmiot i ustawienie `vampire`. Skrót danych aktora wraz z Itemami i ich ID był identyczny przed i po operacji. Ponowienie po przeładowaniu świata dało ten sam wynik. |
| C — usunięte kompendium, „Yes” | **PASS** | 38 → 50 Itemów. Użyto zachowanego w świecie Splata z poprzedniego odbioru. Pak `world.pr001-source` był usunięty, a katalog świata zawierał 0 pasujących Ability. Foundry wypisało oczekiwane ostrzeżenie i ukończyło wymianę. Na karcie pojawił się dokładnie jeden **Test Talent** (`testtalent`), a na aktorze dokładnie jeden Splat z identyfikatorem linii `werewolf`, Rage, Gnosis, pięć form i ten sam przedmiot. |
| Stara postać, karta zablokowana | **PASS** | Duplikat wampira zapisanego na `2ebef8e` miał 37 Itemów, ustawienie `vampire` i 0 Splatów. Foundry pokazało **Can not edit as sheet is locked!** Dialog wymiany się nie otworzył. Skrót danych aktora się nie zmienił. |
| Ta sama postać po odblokowaniu, „No” | **PASS** | Dialog się otworzył. Po anulowaniu nadal było 37 Itemów i 0 Splatów. Skrót danych był identyczny jak przed zablokowaną próbą. |
| Ta sama postać po odblokowaniu, „Yes” | **PASS** | 37 → 49 Itemów. Po potwierdzeniu pojawił się dokładnie jeden Splat Werewolf wraz z Rage, Gnosis i pięcioma formami. Przedmiot odziedziczony po starej postaci zachował ID. |

**Metoda i trwałość.** Makro wysyłało standardowe zdarzenia DOM `dragstart`, `dragover` i `drop`. W każdej próbie dane w `DataTransfer` pochodziły z obsługi `dragstart` przez rzeczywisty katalog Foundry. Zdarzenie `drop` odbierała otwarta karta PC. Kłódkę oraz „Yes” i „No” klikano w interfejsie. Próba przeciągnięcia myszą zarejestrowała początek gestu, ale nie dostarczyła fizycznego `drop` do karty. Po przeładowaniu świata skróty danych pięciu testowych aktorów zgadzały się z pomiarem po zakończeniu prób. Oryginalny aktor z `2ebef8e` zachował skrót z pierwszego odbioru.

Skróty SHA-256 obejmowały dane aktora i osadzone Itemy, z uporządkowaniem kluczy i Itemów według ID oraz pominięciem `_stats`. W B przed i po obu próbach wynik wynosił `dd2700716d94795fd7ae3fe0c4bf356912d0f35ece8b8eabcf9813ab5a132db8`. Dla starej postaci po blokadzie i po „No” było to `771a5361d467db5fb4167977662721b9bbc70320de453d4baa3d13ae351b762c`. Podczas pierwszej próby B klient zgłosił krótką utratę połączenia. Po odzyskaniu połączenia i przeładowaniu powtórzono B bez błędu. W C pojawił się komunikat `WoD | Installing Splat | Compendium world.pr001-source not found.`

**Niezależnie powtórzone testy Node.** Ten sam plik `tests/drop-splat-flow.test.mjs` dał 7/7 FAIL na rodzicu, w tym `[]` zamiast Vampire w [asercji pierwszej instalacji](https://github.com/ThresholdOps/Foundry_WoD20/blob/159facbd18ed33348d7cf661b4e29353065f19aa/tests/drop-splat-flow.test.mjs#L152). Na kandydacie `node --test tests/drop-splat-flow.test.mjs` dało 7/7 PASS, a `npm test` dało 218/218 PASS.

Po odbiorze przywrócono oficjalne WoD20 7.4.0. Oba sprawdzane pliki były bajtowo zgodne z oficjalnym archiwum wydania. Foundry pozostawiono w Setup. Świat `Augment Attributes R1` pozostał wyłączony.

OUT OF SCOPE — migracja wsteczna, odrzucenie zapisu przez serwer po usunięciu starego Splata (RSK-018), drugi klient i aktorzy tokenowi.
