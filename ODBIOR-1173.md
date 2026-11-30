# Odbiór #1173 na WoD20 7.4.0

Stan z 30 listopada 2026. **PASS dla wszystkich sześciu pul obrażeń z karty PC w Foundry 14.371.** Charon i Moros niezależnie uzyskali **219/219 w Node** na `1894e68ee87cdddf6509587b9096d018be4c58f5`. Rodzic to `32e360a6953d41685bc605ba2cc68e9998b2f9b8`. Na rodzicu z samymi 13 nowymi testami 3 przeszły, a 10 nie przeszło. **Odbiór ustawień w istniejącym świecie Foundry 14.371 zamknięty — PASS.** Migracja utworzyła oba rekordy. Późniejszy wybór GM przetrwał przeładowanie klienta i ponowne uruchomienie świata.

Gałąź z poprawką `feat/1173-damage-wound-penalties` i commit `1894e68` mają na GitHubie identyczną historię do tego miejsca (0 przed, 0 za). Względem bazy 7.4.0 poprawka obejmuje jeden commit i 13 plików. Raport i archiwum ZIP są na osobnej gałęzi `handoff/1173`. [Porównanie bazy z poprawką](https://github.com/ThresholdOps/Foundry_WoD20/compare/32e360a6953d41685bc605ba2cc68e9998b2f9b8...1894e68ee87cdddf6509587b9096d018be4c58f5) · [Gałąź z poprawką](https://github.com/ThresholdOps/Foundry_WoD20/tree/feat/1173-damage-wound-penalties)

## Rzuty obrażeń z karty PC

Próba dotyczy trzech broni na tej samej karcie PC w świecie `wod20-1173-acceptance`. Warunkiem rozpoczęcia pomiaru jest bazowa pula 6 kości dla każdej broni, kara za rany −2 oraz wyłączone szał i ignorowanie bólu. Porównujemy liczbę kości na karcie czatu po rzucie obrażeń, przy zerowym bonusie z trafienia.

| Włączona kara za rany | Node na `1894e68` (miecz / pazury / broń dystansowa) | Foundry 14.371, rzut z karty |
| --- | --- | --- |
| Tylko dla broni białej i naturalnej | 4 / 4 / 6 | **4 / 4 / 6** |
| Tylko dla broni dystansowej | 6 / 6 / 4 | **6 / 6 / 4** |

30 listopada 2026 tunel odpowiedział. Charon zalogował się jako GM na kopii `wod20-1173-acceptance` w Foundry 14.371. Pliki `module/settings.js`, `module/dialogs/dialog-weaponv2.js` i `module/scripts/combat-helpers.js` podawane przez serwer były zgodne z `1894e68`.

O 12:38:19 CET karta PC **1173 — próba obrażeń** (`Actor.wjrbOs3OTFAAOuN2`) była otwarta. Makro przygotowało postać oraz broń i odczytało dane aktora. Nie wykonywało rzutów.

| Kontrola przed pierwszym rzutem | Odczyt z Foundry |
| --- | --- |
| Rany i warunki | `wod.health.wounded`, kara −2, szał `false`, ignorowanie bólu `false` |
| Ustawienia kary za rany | Broń biała i naturalna `true`, dystansowa `false` |
| Siła używana do rzutu | `system.attributes.strength.total = 1` |
| 1173 Miecz / 1173 Pazury | Dwa Itemy `Melee Weapon`, kolejno `isnatural = false` i `true`. Obie bronie mają obrażenia Siła + 4. |
| 1173 Pistolet | `Ranged Weapon`, stałe 6 kości obrażeń |

Przy odczytanej Sile 1 miecz i pazury dawałyby bazę 5. Podczas ustawiania Siły na 2 urwało się połączenie z przeglądarką. Końcowa wartość Siły wymaga odczytu na tej samej postaci. Dopiero przy Sile 2 wszystkie trzy pule bazowe wynoszą 6. Liczba zebranych kart czatu z rzutami obrażeń wynosi **0/6**.

### Pomiar wieczorny w Brave, 30 listopada 2026

Charon wykonał dwa bezpośrednie rzuty obrażeń pazurami na tej samej postaci w Foundry 14.371. Oba dialogi pokazały `Strength (2) + 4 Lethal` i `Attack roll bonus: 0`. Karta postaci pokazała `Wound penalty: -2`. Dwie kropki Siły początkowo dawały w dialogu `Strength (1)`. Po zapisaniu na odblokowanej karcie kolejno jednej i dwóch kropek dialog pokazał Siłę 2. Kontrolnego ataku mieczem z wcześniejszego etapu nie wliczono.

| Włączona kara | Broń | ID wiadomości Foundry | Oczka na czacie | Liczba kości |
| --- | --- | --- | --- | --- |
| Tylko biała i naturalna | 1173 Pazury | `dbaxn0akwhMxky6T` | 3, 2, 3, 4 | **4** |
| Tylko dystansowa | 1173 Pazury | `ZdHiIWkQOHP4vNnP` | 3, 7, 10, 2, 7, 6 | **6** |

**Pierwszy etap dał 2/6 pomiarów.** Dla bezpośredniego rzutu wyłączono `Roll attack` i pozostawiono `Roll damage` na trzech testowych Itemach. Na karcie PC w zakładce Combat kliknięcie nazwy miecza i pistoletu nie otworzyło dialogu obrażeń. Nazwa pazurów otworzyła dialog. W wyrenderowanych wierszach wszystkie trzy nazwy miały `data-object="Damage"`, a tylko pazury miały `data-action="rollDice"`. Na tym etapie brakowało pul miecza i pistoletu. Ten wynik dotyczy ścieżki bezpośredniej na tej karcie. Po próbie przywrócono `Roll attack` trzem przedmiotom i zapisano początkowy układ kar (biała i naturalna włączona, dystansowa wyłączona).

### Miecz i pistolet po trafieniu — PASS

W Brave, w tym samym świecie i na tej samej postaci, Charon wykonał cztery pojedyncze ataki z zakładki Combat. Każdy trafił. Przed pierwszym atakiem wyłączył `Successes add to damage`. Po zapisaniu każdej konfiguracji sprawdził oba przełączniki kar w ponownie otwartym formularzu. Wszystkie cztery dialogi obrażeń pokazały `Attack roll bonus: 0`. Charon policzył kości na osobnych kartach `(Damage)`.

| Włączona kara | Broń | ID wiadomości Foundry | Oczka na czacie | Liczba kości |
| --- | --- | --- | --- | --- |
| Tylko biała i naturalna | 1173 Miecz | `vFWqO55iQcuPMWOJ` | 8, 10, 6, 1 | **4** |
| Tylko biała i naturalna | 1173 Pistolet | `ky4Yo6wIgBptfnw2` | 1, 8, 8, 5, 10, 4 | **6** |
| Tylko dystansowa | 1173 Miecz | `E529jhuMrR5hy2Yi` | 9, 8, 1, 3, 2, 1 | **6** |
| Tylko dystansowa | 1173 Pistolet | `LPkEMDAVlRxeP3Nq` | 3, 6, 3, 4 | **4** |

Razem z dwoma bezpośrednimi rzutami pazurami daje to **6/6 PASS** dla podziału kary za rany. Po pomiarze Charon przywrócił i odczytał trzy wartości początkowe w formularzu: doliczanie sukcesów włączone, kara dla broni białej i naturalnej włączona, kara dla dystansowej wyłączona.

### Kontrola regresji na oficjalnym WoD20 7.4.0

30 listopada 2026 Charon powtórzył próbę otwierania dialogu na Foundry 14.371, w świecie `wod20-1173-acceptance`, na tej samej postaci (`Actor.wjrbOs3OTFAAOuN2`). Codex VPS zgłosił wdrożenie `32e360a6953d41685bc605ba2cc68e9998b2f9b8`. Przed pomiarem Charon niezależnie porównał przez HTTP `module/settings.js`, `module/dialogs/dialog-weaponv2.js` i trzy szablony `combat_{melee,ranged,natural}.hbs` z tym commitem. Wszystkie pięć plików było identycznych bajt po bajcie. Następnie odświeżył otwartą kartę Brave i ponownie otworzył postać.

Na każdym z trzech przedmiotów Charon wyłączył `Roll attack` przy włączonym `Roll damage`. Po zablokowaniu karty kliknął nazwy przedmiotów w zakładce Combat. Pierwsza kolejność to miecz, pistolet, pazury. Druga to pazury, pistolet, miecz. Każde kliknięcie zaczynało się przy zamkniętym dialogu broni. Obserwacja dotyczyła otwarcia dialogu. Charon zamykał dialog pazurów bez rzutu.

| Kliknięta nazwa | Otwarcia dialogu na `32e360a` | Wcześniejszy wynik na `1894e68` |
| --- | --- | --- |
| 1173 Miecz | 0/2 | Dialog się nie otworzył |
| 1173 Pistolet | 0/2 | Dialog się nie otworzył |
| 1173 Pazury | 2/2, `Roll damage 1173 Pazury` | Dialog się otworzył |

**Werdykt.** Brak bezpośredniego dialogu obrażeń miecza i pistoletu na tej karcie PC występuje już w oficjalnym 7.4.0. Pazury potwierdziły działanie kliknięcia w obu przebiegach. Porównanie zamyka zastrzeżenie o regresji w #1173. Po próbie przywrócono `Roll attack` na trzech przedmiotach i zablokowano kartę. Laboratorium pozostało na oficjalnym 7.4.0.

## Nóż do rzucania i reguła V20

W *Vampire: The Masquerade – 20th Anniversary Edition*, na drukowanej s. 121 (strona 129 w PDF), kara za rany obejmuje obrażenia ataków opartych na Sile. Podręcznik wyłącza broń mechaniczną, za przykład podaje broń palną i pozostawia rozstrzygnięcie Narratorowi.

W #1173 o zastosowaniu kary decyduje typ Itemu. Broń naturalna jest Itemem typu `Melee Weapon`. Nóż do rzucania można zapisać jako `Ranged Weapon` i wybrać Siłę jako atrybut obrażeń. Wtedy o karze decyduje przełącznik dystansowy. Ten przypadek wyznacza granicę podziału uzgodnionego w zgłoszeniu. [Propozycja Johana](https://github.com/JohanFalt/Foundry_WoD20/issues/1173#issuecomment-3032448443) · [Odpowiedź autora](https://github.com/JohanFalt/Foundry_WoD20/issues/1173#issuecomment-3032455735) · [Wybór ustawienia w kodzie](https://github.com/ThresholdOps/Foundry_WoD20/blob/1894e68ee87cdddf6509587b9096d018be4c58f5/module/scripts/combat-helpers.js#L31-L37)

Charon powtórzył przykład Morosa na badanym commicie. PC miał Siłę 2 i karę −2. Item typu `Ranged Weapon` miał `damage.attribute = "strength"` i `damage.bonus = 1`. Odczyt pochodzi z liczby kości na karcie czatu po produkcyjnym `DialogWeaponV2` i `DiceRoller` uruchomionych w Node z atrapami Foundry.

| Włączona kara za rany | Kości w rzucie obrażeń |
| --- | ---: |
| Tylko dla broni białej i naturalnej | 3 |
| Tylko dla broni dystansowej | 1 |

Zastosowanie reguły opartej na Sile do tej samej puli daje 1 kość (2 + 1 − 2). Oba odczyty w tabeli dotyczą opisanego Itemu testowego.

Tekst do opisu PR-a dla Johana

 *Wound penalties follow the weapon’s Foundry item type. Claws configured as a natural Melee Weapon use the melee setting. A thrown knife configured as a Ranged Weapon uses the ranged setting even when its damage is based on Strength.*

## Próba w istniejącym świecie V14

**Świat testowy** `wod20-1173-acceptance`, Foundry **14.371**, WoD20 `1894e68ee87cdddf6509587b9096d018be4c58f5`. Codex VPS potwierdził wdrożenie kandydata. Charon przed pierwszym logowaniem i po ponownym uruchomieniu świata porównał z commitem pięć plików podawanych klientowi. Zgadzały się `wod.js`, `module/settings.js`, `module/scripts/combat-helpers.js` i oba dialogi broni (`dialog-weapon.js`, `dialog-weaponv2.js`). [Kod migracji](https://github.com/ThresholdOps/Foundry_WoD20/blob/1894e68ee87cdddf6509587b9096d018be4c58f5/module/settings.js#L1-L17)

### Kolejność pomiarów

Stan wyjściowy pochodzi od Codexa VPS. Pozostałe odczyty wykonał Charon jako aktywny GM 30 listopada 2026. Godziny w tabeli podano w strefie Europe/Warsaw (CET). Przy każdym odczycie wartości zapisane w dokumentach zgadzały się z wartościami używanymi przez klienta.

| Etap | Dawna wspólna kara | Broń biała i naturalna | Broń dystansowa | Wynik |
| --- | --- | --- | --- | --- |
| Baza 7.4.0 na tej samej kopii. Odczyt po odświeżeniu klienta i z zamkniętej bazy świata (`acceptance-1173/baseline-proof.json` na VPS). | `true` | brak rekordu | brak rekordu | Stan wyjściowy |
| 11:39:56.687 · Pierwsze logowanie GM po wdrożeniu kandydata | `true` | `true` | `true` | **PASS** dla migracji |
| 11:51:09.518 · Wznowienie po utracie połączenia podczas wcześniejszej próby zapisu | `true` | `true` | `true` | Stan zastany |
| 11:51:50.584 · Po ponownym odznaczeniu pola dystansowego i wybraniu „Save”, jeszcze przed F5 | `true` | `true` | `false` | **PASS** dla zapisu z formularza |
| 11:52:14.301 · Po odświeżeniu klienta (F5) | `true` | `true` | `false` | **PASS** |
| 11:54:21.886 · Po zatrzymaniu świata, jego ponownym uruchomieniu i ponownym zalogowaniu GM | `true` | `true` | `false` | **PASS** |

Pierwsze `true` po odzyskaniu połączenia nie pozwala ustalić, co stało się z wcześniejszą próbą zapisu. Dla rozstrzygającej próby GM w formularzu „Rolling dices rules” odznaczył wyłącznie „Apply wound penalties to damage with ranged weapons”. Makro odczytało zapisane `false` jeszcze w tej samej sesji, przed przeładowaniem strony.

Restart świata wykonano przez „Return to Setup”. W Setup interfejs `/api/status` zwrócił `active: false`. Po „Launch World” zwrócił `active: true`, identyfikator `wod20-1173-acceptance` oraz 0 zalogowanych. Następnie GM zalogował się ponownie i odczytał rekordy. W otwartym ponownie formularzu WoD20 pole broni białej i naturalnej było zaznaczone, a pole broni dystansowej odznaczone.

### Identyfikatory i metoda odczytu

| Klucz w przestrzeni `worldofdarkness` | ID przy pierwszym logowaniu i we wszystkich kolejnych odczytach |
| --- | --- |
| `usePenaltyDamage` | `PPFd2XLrwAemRkSk` |
| `usePenaltyDamageMelee` | `09A8Vt09eivSlpTM` |
| `usePenaltyDamageRanged` | `zEy2EduhQyeuSIt4` |

Makro **1173 — odczyt ustawień świata** zapisywało w konsoli czas UTC, wersję Foundry, świat, status aktywnego GM oraz trzy wartości z `storage.getItem`, ich ID z `storage.getSetting` i wartości z `game.settings.get`. Poniższy odczyt można powtórzyć w konsoli klienta.

```js
const namespace = "worldofdarkness";
const store = game.settings.storage.get("world");
console.table(["usePenaltyDamage", "usePenaltyDamageMelee", "usePenaltyDamageRanged"].map(key => {
    const id = namespace + "." + key;
    const doc = store.getSetting(id);
    return {
        key,
        documentId: doc?.id ?? null,
        stored: doc ? store.getItem(id) : "brak dokumentu",
        effective: game.settings.settings.has(id) ? game.settings.get(namespace, key) : "niezarejestrowane"
    };
}));
```
