# PR-007: limity własnego Splata (Moros, 2026-11-29)

Baza: oficjalne WoD20 7.4.0, `32e360a`. Poprawka: fork `ThresholdOps/Foundry_WoD20`, gałąź `fix/splat-power-limit`, commit `ce25503`.

## Wynik

| Limity Splata (umiej./moce) | PC przed instalacją | PC po instalacji | PC po przeładowaniu |
| --- | --- | --- | --- |
| 5/5 | 5/5 | 5/5 | 5/5 |
| 6/8 | 5/5 | **8/5** | **8/5** |
| 8/6 | 5/5 | **6/5** | **6/5** |

- Node na atrapach, 7.4.0: **VERIFIED (Node)**, zgodne z pomiarem Charona. „Po przeładowaniu” = kopia JSON danych zapisanych przez `actor.update()` + ponowne `WoDActor._setAbilityMaxValue` (jedyny krok przygotowania PC, który dotyka tych pól).
- Ten sam test na `ce25503`: 5/5, 6/8, 8/6 we wszystkich kolumnach. `npm test` 209/209 PASS.
- Foundry (klient): **OTWARTE**, procedura niżej.

## Dwa objawy, jedna linia (VERIFIED, odczyt kodu)

`module/scripts/drop-helpers.js:769-770` w 7.4.0:

```js
actorData.system.settings.abilities.defaultmaxvalue = droppedItem.system.settings.abilities.defaultmaxvalue;
actorData.system.settings.abilities.defaultmaxvalue = droppedItem.system.settings.powers.defaultmaxvalue;
```

1. Linia 770 nadpisuje limit umiejętności limitem mocy.
2. W całym `DropSplatToActor` nie ma zapisu `settings.powers.defaultmaxvalue`, więc limit mocy zostaje taki, jaki aktor miał (5).

Poprawka zmienia w linii 770 cel z `abilities` na `powers`. Oba objawy znikają.

## Czego przeładowanie nie zmienia (VERIFIED, odczyt kodu)

- `_onUpdate` wychodzi od razu dla typu `PC`, więc nie przelicza limitów.
- `_prepareCharacterData` → `_setAbilityMaxValue` dla PC tylko zamienia wartość nie-liczbową na 5. Wyjątek: PC z polem bio `wod.bio.vampire.generation` dostaje wszystkie trzy limity z pokolenia (w pamięci, przy każdym przygotowaniu). Dlatego próbę robimy na kopii Splata **Mortal**, nie Vampire.

## Ograniczenie wejścia (VERIFIED, odczyt kodu)

Arkusz Splata w 7.4.0 nie ma pól limitów (`templates/items/**` nie zawiera `defaultmaxvalue`). Limit ustawia się makrem lub konsolą. Żaden z 115 Splatów w paczkach nie ma limitów innych niż 5/5/5, więc w standardowym użyciu defekt jest utajony.

## Procedura w Foundry (do wykonania ręcznie przez Mandora)

Świat testowy z oficjalnym 7.4.0, nie laboratorium #1508. Polecenia wpisuj w konsoli przeglądarki (F12) albo jako makro skryptowe.

1. Wersje: `[game.version, game.system.id, game.system.version]`. Oczekiwane `14.370`, `worldofdarkness`, `7.4.0`. Commitu z klienta nie widać, a gałęzie forka też mają w system.json wersję 7.4.0, dlatego sprawdź kod, który serwer faktycznie podaje:
   ```js
   const src = await (await fetch("/systems/worldofdarkness/module/scripts/drop-helpers.js")).text();
   [src.includes("abilities.defaultmaxvalue = droppedItem.system.settings.powers.defaultmaxvalue"), src.includes("HasInstalledSplat")]
   ```
   `[true, false]` oznacza oficjalne 7.4.0. `[true, true]` oznacza PR-001 (`159facb`), który ma tę samą linię limitów, więc pomiar PR-007 też jest ważny. Wynik `false` na pierwszej pozycji oznacza, że w instancji jest już poprawka PR-007 i oczekiwane wartości to 6/8 oraz 8/6.
2. Zaimportuj „Mortal [modern]” z paczki Splatów do świata, zduplikuj dwa razy, nazwij `PR007 6-8` i `PR007 8-6`, potem:
   ```js
   await game.items.getName("PR007 6-8").update({"system.settings.abilities.defaultmaxvalue": 6, "system.settings.powers.defaultmaxvalue": 8});
   await game.items.getName("PR007 8-6").update({"system.settings.abilities.defaultmaxvalue": 8, "system.settings.powers.defaultmaxvalue": 6});
   ```
   Po F5 potwierdź wejście:
   ```js
   ["PR007 6-8","PR007 8-6"].map(n => { const s = game.items.getName(n).system.settings; return [n, s.abilities.defaultmaxvalue, s.powers.defaultmaxvalue]; })
   ```
3. Utwórz PC `PR007-A` i `PR007-B`. Odczyt (pole zapisane i pole po przygotowaniu):
   ```js
   ["PR007-A","PR007-B"].map(n => { const a = game.actors.getName(n); const z = a._source.system.settings, p = a.system.settings; return [n, "zapis", z.abilities.defaultmaxvalue, z.powers.defaultmaxvalue, "przyg.", p.abilities.defaultmaxvalue, p.powers.defaultmaxvalue]; })
   ```
4. Przeciągnij myszą `PR007 6-8` na kartę `PR007-A`, a `PR007 8-6` na `PR007-B`. Powtórz odczyt z kroku 3.
5. F5 (przeładowanie świata). Powtórz odczyt z kroku 3. Wyeksportuj obu aktorów (prawy klik → Export Data) i dołącz pliki.

6. Sprzątanie w laboratorium: usuń aktorów `PR007-A` i `PR007-B` oraz trzy Itemy Splat (zaimportowany Mortal i dwie kopie `PR007`). Konfiguracji instancji nie zmieniamy.

Oczekiwane na 7.4.0: `PR007-A` 8/5, `PR007-B` 6/5 po kroku 4 i 5. Jeżeli `zapis` różni się od `przyg.`, rozjazd jest w przygotowaniu danych, nie w instalacji. Jeżeli po kroku 4 nadal 5/5, gest nie dotarł do `DropSplatToActor` (sprawdź konsolę).
