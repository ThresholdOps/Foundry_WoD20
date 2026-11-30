# Odbiór #1173 na WoD20 7.4.0

Stan z 30 listopada 2026. Charon i Moros niezależnie uzyskali **219/219 w Node** na `1894e68ee87cdddf6509587b9096d018be4c58f5`. Rodzic to `32e360a6953d41685bc605ba2cc68e9998b2f9b8`. Na rodzicu z samymi 13 nowymi testami 3 przeszły, a 10 nie przeszło. **Odbiór zapisu ustawień w działającym świecie Foundry V14 pozostaje otwarty.**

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

30 listopada odpowiedziała instancja Foundry **14.371**. Jej serwowany `module/settings.js` miał identyfikator Git `43aff1910746b1e4fb02a220c3b4e4743e0dd5a4`, zgodny z bazą 7.4.0. Dla kandydata ten sam plik ma identyfikator `64fa0151f1714c54a39d53f09bbb3da8bfe4280e`. Odczyt pliku potwierdza środowisko i wersję tego pliku. Próba migracji kandydata ma status **NOT RUN**. [Kod migracji](https://github.com/ThresholdOps/Foundry_WoD20/blob/1894e68ee87cdddf6509587b9096d018be4c58f5/module/settings.js#L1-L17)

Na odizolowanej kopii świata należy zebrać poniższe odczyty. Tabela podaje **oczekiwane** wartości dokumentów ustawień. Przy pierwszym starcie kandydata efektywny odczyt może pokazać wartość domyślną jeszcze przed zapisaniem dokumentów. Dlatego sprawdzamy także obecność dokumentu dla każdego klucza.

| Etap | Dawna wspólna kara | Broń biała i naturalna | Broń dystansowa |
| --- | --- | --- | --- |
| Na 7.4.0 GM włącza wspólną karę i zapisuje formularz | `true` | brak dokumentu | brak dokumentu |
| Ta sama kopia uruchomiona na `1894e68`, po zalogowaniu aktywnego GM i zakończeniu migracji | `true` | `true` | `true` |
| GM wyłącza tylko karę dystansową w ustawieniach kości i zapisuje formularz | `true` | `true` | `false` |
| Po ponownym uruchomieniu tego samego świata i otwarciu formularza | `true` | `true` | `false` |

Poniższy odczyt można wykonać w konsoli klienta na każdym etapie. Pole `stored` dotyczy dokumentu w świecie. Pole `effective` podaje wartość dostępną klientowi.

```js
const namespace = "worldofdarkness";
const store = game.settings.storage.get("world");
console.table(["usePenaltyDamage", "usePenaltyDamageMelee", "usePenaltyDamageRanged"].map(key => {
    const id = namespace + "." + key;
    const doc = store.getSetting(id);
    return {
        key,
        stored: doc ? doc.value : "brak dokumentu",
        effective: game.settings.settings.has(id) ? game.settings.get(namespace, key) : "niezarejestrowane"
    };
}));
```
