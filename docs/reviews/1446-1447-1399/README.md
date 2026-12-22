# #1446, #1447, #1399: ustalenia Morosa (przed lekturą raportu Codexa)

Baza: upstream main `e07a2a7d6331ce0791fabebaf4d24cb7e2c98c7e` (2026-12-22, „renown and virtue fixes”), `npm test` 667/667 w Node 22.
Zapisane 2026-12-22, zanim powstał raport Codexa. Codex powinien użyć tego samego SHA.
Dowody: KOD = odczyt; NODE = sonda z atrapami Foundry (`probe-1446.test.mjs`, wyniki w `probe-output-*.txt`); WNIOSEK = bez uruchomienia. W Foundry nic nie sprawdzano. Treści zgłoszeń nie czytałem ponownie; opieram się na analizie z 2026-12-13.

## 1. Droga premii: od zapisu do użycia

| Krok | Samodzielny Bonus (Item) | Wpis `system.bonuslist` |
|---|---|---|
| Zapis | `bonus-sheet.html`, pola `system.type/settingtype/value` zapisywane wprost | `dialog-bonus.js` `_saveForm`: cały `bonuslist` przez `item.update`; albo przeciągnięcie Bonusu (`applyDroppedBonus` → `bonusItemToListEntry`) |
| Cel | `settingtype`: goły klucz, znaczenie nadaje mu dopiero `type` | to samo; lista pól kopiowana jawnie, więc nowe pole wymaga dopisania w obu miejscach |
| Włączenie | własne `isactive` | `isactive` wpisu, przestawiane razem z nośnikiem (`action-helpers.js`) |
| Kości | dialog czyta `Get*Buff` przy budowie puli | ta sama pętla |
| Wartość | `totals.js` liczy od bazy do `attributes[x].total` | to samo |

Zmiana `type` w oknie nie czyści `settingtype` (KOD). Po zmianie typu z Atrybutu na Zaletę zostałby cel `strength`: premia zapisana, lecz martwa. Nowy typ musi wymagać poprawnego celu przy zapisie. Talen nie przyjmuje premii (NODE).

## 2. #1446: kości do Advantage

**Dziś brak wejścia.** Rzut bezpośredni: `dialog-generalroll.js`, gałąź `noability`, czyta `advantage.roll`. Moc: `dialog-power.js`, `_handleDice1/2AdvantagePC`, Path osobno. Żadna nie pyta o premie do Zalety.

Siła Woli 5, Wits 2, premia +2 (NODE):

| Premia | Bezpośrednio | Moc, dice1 | Moc, Wits + dice2 |
|---|---|---|---|
| brak | 5 | 5 | 7 |
| `attribute_dice_buff` na `willpower` | 5 | 5 | 7 |
| `ability_buff` na `willpower` | 5 | 5 | **9** |
| prototyp `advantage_dice_buff` | 7 | 7 | 9 |

Dane w trzecim wierszu nie dają się wybrać w UI, ale pokazują, że `ability_buff` porównuje sam klucz i działa tylko w dice2. Obie formy zapisu premii dają to samo.

- Zero: cecha z oceną 0 daje 0 kości; prototyp z +2 daje 2.
- Brak cechy: moc daje 0 z pustą nazwą, rzut bezpośredni 0 i błąd w konsoli. Prototyp nie dodaje wtedy premii.
- Podwójne naliczenie: `frenzy_buff` i premia do Samokontroli sumują się, a limit krwi działa po nich (NODE: krew 4 → 4 kości). Ta sama cecha w obu polach mocy dostaje premię dwa razy (7 + 7), tak jak dziś `attribute_dice_buff` (KOD).

## 3. #1447: wartość Blood Pool

Wejście: `_applyGenerationToBloodPool` (`wod-actor-base.js:1140`), przy każdym przygotowaniu PC. Premii nie czyta.

- Wampir 13. pokolenia z ręcznie wpisanym maks. 12 i krwią 12 → maks. 10, krew 10, jeden zapis (NODE). Obejście ręczne jest kasowane.
- PC bez pola pokolenia (np. ghul): funkcja kończy się od razu, ręczne 12 zostaje (NODE). To maksimum jest jednocześnie bazą i wynikiem.
- Zero: krew 0 to poprawny stan i nie wpływa na maksimum. Brak Itemu Blood Pool: nie ma czego podnosić (KOD).
- `useroll=false`: premia kości do tej Zalety nic nie znaczy.
- Podwójne naliczenie: dla wampira `max = tabela(pokolenie) + premie` jest stabilne, bo baza jest liczona od nowa. Dla ghula to samo dopisywanie daje 12, 14, 16 (model arytmetyczny). Potrzebna jest osobno przechowana baza albo wartość wyłącznie pochodna.
- Inne pule mają własne zależności: maks. Quintessence ustawia też maks. Paradox, a maks. Essence Pool wynika z Essence (KOD).

## 4. #1399: relikt dający kropkę Prime

Wejście: Item `Sphere`, `system.value`; okno czaru rysuje tyle kropek, ile wynosi `value`. Pula kości to Arete, nie Sfera.

| Stan (NODE) | Okno czaru | Rota z Prime 3 |
|---|---|---|
| Prime 2 + relikt +1 | 2 kropki | rzuca, 3 kości, trudność 6 |
| Prime 0 + relikt +1 | wiersz ukryty | rzuca tak samo |
| brak Itemu Prime + relikt | brak wiersza | **TypeError** w `_castSpell` |

- Relikt nic dziś nie robi. Rota nie sprawdza oceny Sfery, więc premia wpływałaby głównie na czar bez Roty.
- Kropka Prime zmienia dostępne rangi i przez wybraną rangę trudność, **nie dodaje kości**.
- Podwójne naliczenie: grozi, gdy premię dopisze się do `system.value` albo doliczy osobno na karcie i w oknie.
- Nierozstrzygnięte: czy relikt może otworzyć Sferę od zera, czy wartość ogranicza Arete i czy +1 liczy się do progu specjalizacji.

## 5. Gdzie współdzielenie daje zły wynik

**A. Wspólna „premia do Advantage” zapisana w `.roll`.** Legacy Werewolf, Furia 5, Siła Woli 5, Charyzma i Manipulacja 2. Premia +2 *kości* do Furii podnosi `.roll` do 7, więc `totals.js:109` uznaje, że Furia przewyższa Siłę Woli, i obniża oba Atrybuty do **0** (NODE). Premia do rzutu zmienia wtedy kartę. Dotyczy legacy; PC nie ustawia dziś `hasrage`.

**B. Wspólne „dodaj do wartości”.** +1 do Prime potraktowane jak +1 kość daje 4 kości zamiast 3, a nadal nie daje trzeciej kropki. +2 do Blood Pool potraktowane jak kości nie robi nic.

**C. Skopiowanie `_applyAbilityBuffs`.** Ta metoda robi `+=` po rozwiązaniu cechy. Dla PC bez Occult premia +2 rośnie z każdym odświeżeniem okna: **2, 4, 6** (NODE, istniejący defekt). Taka sama konstrukcja w #1446 powieliłaby go.

**D. Samo `id` nie zawsze wskazuje jedną cechę.** `conviction` to Cnota Demona i pula Łowcy, `faith` ma cztery warianty w paczce, `time` to Sfera i Realm. Klucz musi iść razem z rodzajem celu. Hybryda z dwiema Conviction dostanie premię do obu, a `getAdvantage` czyta pierwszą.

Bezpiecznie wspólne: zapis, `isactive`, zbieranie wpisów z obu form. Osobne: typ premii, cel i miejsce użycia.

## 6. Zgodność i rozszerzalność

- Nowy typ nie koliduje ze starymi: istniejące `Check*/Get*` porównują `type`. Migracja niepotrzebna. Prototyp: 667/667 istniejących testów.
- Starsza wersja systemu zignoruje nowy typ; wpis pozostanie w danych (WNIOSEK).
- #1447 i #1399 da się dołożyć później, jeśli #1446 nazwie typ `advantage_dice_buff` i nie obieca „wartości”. Wspólny może być kolektor wpisów, nie funkcja licząca wynik.

## 7. Werdykty

- **#1446: wykonalne teraz.** Mała zmiana w obliczeniach, większość pracy to UI i testy.
- **#1447: wykonalne osobno, po decyzji o bazie.** Etap 1 mógłby objąć tylko wampira PC z pokoleniem. Ghul i inne pule wymagają pola bazowego.
- **#1399: technicznie wykonalne, niegotowe.** Najpierw trzy reguły z sekcji 4 i odpowiedź Johana.

## 8. Najmniejszy zakres #1446

1. Jeden typ `advantage_dice_buff`; cel = `system.id` Zalety z `useroll=true`. Bez Renown, Cnót Łowcy, Blood Pool i Sfer.
2. Jeden czysty kolektor w `BonusHelper`; tylko PC, tylko dla znalezionej Zalety, wynik dodawany przy przypisaniu wartości, bez zapisu do Itemu i bez `+=` w stanie okna.
3. Miejsca: rzut bezpośredni, moc dice1/dice2 (z Path), szał PC i rzut Arete. Dwa ostatnie wynikają z decyzji D-2 (premia działa dla cechy użytej w rzucie). Prototyp rdzenia: 5 plików, +27/−12.
4. UI: lista typów, wybór celu i walidacja w obu edytorach, lista efektów na karcie, `en.json`.
5. Testy: obie formy zapisu, nieaktywna, 0, brak cechy, trzy odświeżenia, Samokontrola z limitem krwi, stare typy bez zmian.

Poza zakresem i do nazwania w opisie: Other Trait, magiczny przedmiot, Fetysz, Paradox, `api.rollAdvantage`, legacy, premie trudności.

## 9. Defekty zauważone przy okazji (nie ruszane)

- PC bez Gnozy aktywuje Fetysz: „Willpower (undefined)” i 0 kości przy Sile Woli 5 (NODE).
- `ability_buff` narasta przy brakującej Zdolności (5C).
- Rota ze Sferą, której PC nie ma, rzuca TypeError (sekcja 4).

## 10. Pliki

- `probe-1446.test.mjs`, `probe-output-e07a2a7.txt`: sondy na czystym main i ich wynik.
- `prototype-core-e07a2a7.patch`: jednorazowy prototyp samych obliczeń, nie kandydat do scalenia.
- `probe-1446-proto.test.mjs`, `probe-output-prototype.txt`: te same sondy i przypadki brzegowe na prototypie.

Uruchomienie: `UP=<katalog repozytorium> node --test probe-1446.test.mjs`. Wariant `-proto` wymaga nałożonego patcha.
