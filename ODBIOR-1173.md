# Odbiór #1173 na WoD20 7.4.0

Stan z 30 listopada 2026. Charon i Moros niezależnie uzyskali **219/219 w Node** na `1894e68ee87cdddf6509587b9096d018be4c58f5`. Rodzic to `32e360a6953d41685bc605ba2cc68e9998b2f9b8`. Na rodzicu z samymi 13 nowymi testami 3 przeszły, a 10 nie przeszło. **PASS dla migracji ustawień przy pierwszym logowaniu GM w Foundry 14.371. Trwałość późniejszego wyboru GM pozostaje do sprawdzenia.**

## Nóż do rzucania i reguła V20

W *Vampire: The Masquerade – 20th Anniversary Edition*, na drukowanej s. 121 (strona 129 w PDF), kara za rany obejmuje obrażenia ataków opartych na Sile. Podręcznik wyłącza broń mechaniczną, za przykład podaje broń palną i pozostawia rozstrzygnięcie Narratorowi.

W #1173 o zastosowaniu kary decyduje typ Itemu. Broń naturalna jest Itemem typu `Melee Weapon`. Nóż do rzucania można zapisać jako `Ranged Weapon` i wybrać Siłę jako atrybut obrażeń. Wtedy o karze decyduje przełącznik dystansowy. Ten przypadek wyznacza granicę podziału uzgodnionego w zgłoszeniu. [Propozycja Johana](https://github.com/JohanFalt/Foundry_WoD20/issues/1173#issuecomment-3032448443) · [Odpowiedź autora](https://github.com/JohanFalt/Foundry_WoD20/issues/1173#issuecomment-3032455735) · [Wybór ustawienia w kodzie](https://github.com/ThresholdOps/Foundry_WoD20/blob/1894e68ee87cdddf6509587b9096d018be4c58f5/module/scripts/combat-helpers.js#L31-L37)

Charon powtórzył przykład Morosa na badanym commicie. PC miał Siłę 2 i karę −2. Item typu `Ranged Weapon` miał `damage.attribute = "strength"` i `damage.bonus = 1`. Odczyt pochodzi z liczby kości na karcie czatu po produkcyjnym `DialogWeaponV2` i `DiceRoller` uruchomionych w Node z atrapami Foundry.

| Włączona kara za rany | Kości w rzucie obrażeń |
| --- | ---: |
| Tylko dla broni białej i naturalnej | 3 |
| Tylko dla broni dystansowej | 1 |

Zastosowanie reguły opartej na Sile do tej samej puli daje 1 kość (2 + 1 − 2). Oba odczyty w tabeli dotyczą opisanego Itemu testowego.

## Próba w istniejącym świecie V14

**Świat testowy** `wod20-1173-acceptance`, Foundry **14.371**, WoD20 `1894e68ee87cdddf6509587b9096d018be4c58f5`. Codex VPS potwierdził wdrożenie tej wersji na kopii. Przed pierwszym logowaniem Charon odczytał z instancji identyfikator świata, wersję Foundry i liczbę zalogowanych użytkowników (0). Porównał też z commitem pięć plików podawanych klientowi. Zgadzały się `wod.js`, `module/settings.js`, `module/scripts/combat-helpers.js` oraz oba dialogi broni (`dialog-weapon.js`, `dialog-weaponv2.js`). [Kod migracji](https://github.com/ThresholdOps/Foundry_WoD20/blob/1894e68ee87cdddf6509587b9096d018be4c58f5/module/settings.js#L1-L17)

| Etap i źródło | Dawna wspólna kara | Broń biała i naturalna | Broń dystansowa | Wynik |
| --- | --- | --- | --- | --- |
| Baza 7.4.0 na tej samej kopii. Codex VPS odczytał ustawienia po przeładowaniu klienta i ponownie z zamkniętej bazy świata (`acceptance-1173/baseline-proof.json` na VPS). | `true` | brak rekordu | brak rekordu | Stan wyjściowy |
| Pierwsze logowanie aktywnego GM na kandydacie. Charon, 30.11.2026, 11:39:56 CET. | `true` | `true` | `true` | **PASS** |
| Formularz WoD20 „Rolling dices rules” przed zmianą. Odczyt pól w przeglądarce. | — | zaznaczone | zaznaczone | Zgodne z rekordami |
| Próba wyłączenia tylko kary dystansowej i zapisania formularza. Połączenie z przeglądarką przerwało się w trakcie tej czynności. | — | — | — | Brak odczytu po próbie zapisu |
| Po odświeżeniu klienta (F5) na kandydacie | — | — | — | **NOT RUN** |
| Po zatrzymaniu i ponownym uruchomieniu tej samej kopii świata | — | — | — | **NOT RUN** |

### Rekordy po pierwszym logowaniu GM

Makro odczytowe GM sprawdziło magazyn ustawień świata i wypisało wynik do konsoli o `2026-11-30T10:39:56.687Z`. Klient raportował `activeGM = true`. Wszystkie trzy rekordy miały własny identyfikator. Wartości zapisane zwróciło `getItem`, a wartości używane przez klienta zwróciło `game.settings.get`.

| Klucz w przestrzeni `worldofdarkness` | ID dokumentu | Wartość zapisana | Wartość używana przez klienta |
| --- | --- | --- | --- |
| `usePenaltyDamage` | `PPFd2XLrwAemRkSk` | `true` | `true` |
| `usePenaltyDamageMelee` | `09A8Vt09eivSlpTM` | `true` | `true` |
| `usePenaltyDamageRanged` | `zEy2EduhQyeuSIt4` | `true` | `true` |

### Wznowienie

Na tej samej kopii można ponownie uruchomić zapisane makro **1173 — odczyt ustawień świata**. Pierwszy odczyt pokaże, czy próba zapisu zdążyła trafić do świata. Jeśli dystans nadal ma wartość `true`, GM wyłącza tylko pole „Apply wound penalties to damage with ranged weapons” w formularzu „Rolling dices rules” i zapisuje. Oczekiwany układ po zapisie, po F5 i po ponownym uruchomieniu świata to kolejno dla trzech kluczy `true / true / false`.

Ten sam odczyt można porównać w konsoli klienta.

```js
const namespace = "worldofdarkness";
const store = game.settings.storage.get("world");
console.table(["usePenaltyDamage", "usePenaltyDamageMelee", "usePenaltyDamageRanged"].map(key => {
    const id = namespace + "." + key;
    const doc = store.getSetting(id);
    return {
        key,
        documentId: doc?.id ?? null,
        stored: doc ? doc.value : "brak dokumentu",
        effective: game.settings.settings.has(id) ? game.settings.get(namespace, key) : "niezarejestrowane"
    };
}));
```
