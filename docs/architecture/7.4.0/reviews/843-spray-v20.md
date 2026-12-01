# #843 — Spray w WoD20 a Strafing w Vampire V20

1 grudnia 2026. **Odbiór edycji premii do obrażeń pozostaje PASS. Zgodność całego Spray z podręcznikiem ma wynik FAIL.** Weryfikacja obejmuje reguły związane ze zgłoszeniem #843. Wcześniejszy [odbiór w Foundry](odbior-843-foundry-14.371.md) dokumentuje działanie interfejsu.

## Pomiar

Foundry 14.371, Brave, GM, świat `wod20-1173-acceptance`. Ta sama postać Mortal i ten sam testowy pistolet z bazą 6. Włączono Ignore pain, aby wyłączyć z porównania karę −2. Przenoszenie sukcesów włączone, Dodge modifier 0, automatyka amunicji wyłączona. Wykonano rzuty z karty, zwiększając modyfikator ataku do 18, aby uzyskać nadwyżkę. Wyniki kości obrażeń odczytano z czatu. Test ustawień trybów w ostatnim wierszu wykonano osobno, bez zmieniania proponowanej premii.

| Przypadek | Foundry | Odczyt V20 |
|---|---|---|
| Jeden cel w obszarze, 8 sukcesów | Pole tylko do odczytu pokazało +7. Wypadło 13 kości. Atak `4edj4ev9TXj79dwQ`, obrażenia `2ARLwITkCLhVARp1`. | S. 278 przydziela celowi tylko połowę sukcesów, czyli 4. Dosłownie dodanie przydzielonych sukcesów daje 6 + 4 = 10. Przy zastosowaniu także ogólnej zasady pierwszego sukcesu z s. 272 wychodzi 6 + 3 = 9. Obie interpretacje wykluczają 13. |
| Dwa cele, 4 sukcesy | Dwie pule po 7 kości. Atak `lu0xh0za5uTcG7YJ`, obrażenia `ek3v51WWjtoh1izQ`. | Po 2 sukcesy na cel. Dodanie wszystkich przydzielonych daje 8/8. Przy liczeniu tylko nadwyżki ponad trafienie wychodzi 7/7. Samo 7/7 nie rozstrzyga interpretacji. |
| Niepodzielna reszta | Odczyt kodu: kolejne kości trafiają do kolejnych pozycji listy, od pierwszej. | S. 278 zostawia wybór celu dla reszty atakującemu. |
| Premie w oknie ataku | Single Shot: 2 / trudność 3. Burst: 5 / 4. Full-auto i Spray: 12 / 5. | Względem Single Shot: Burst dodaje 3 kości zamiast 2, trudność +1 zgodna. Full-auto i Spray dodają 10 kości i +2 trudności, zgodnie z s. 277–278. |

## Zakres wniosku

Podstawą porównania są *Vampire: The Masquerade — 20th Anniversary Edition*, s. 272 (nadwyżka sukcesów), 275 (obrona), 277–278 (Automatic Fire, Strafing, Three-Round Burst). Zasada stołu pomijająca premię do obrażeń z Brawl jest opisana przez autora [#843](https://github.com/JohanFalt/Foundry_WoD20/issues/843). Edycja pojedynczego rzutu pozwala ją zastosować oraz rozliczyć sukcesy uniku, o ile po obronie nadal jest trafienie. Nie należy jednocześnie odejmować tych samych sukcesów w polu premii i w Dodge modifier.

Porównano kod [7.4.0](https://github.com/ThresholdOps/Foundry_WoD20/blob/32e360a6953d41685bc605ba2cc68e9998b2f9b8/module/dialogs/dialog-weaponv2.js#L663) i [kandydata](https://github.com/ThresholdOps/Foundry_WoD20/blob/2e2ae2ea62e8026eedc9bec795a471ba45a3b384/module/dialogs/dialog-weaponv2.js#L705). Od warunku Spray z więcej niż jednym celem do końca funkcji kod jest identyczny. Przy jednym celu bierze pełną nadwyżkę. Przy kilku rezerwuje po sukcesie na trafienie i rozdziela resztę. Obie wersje mają też premię ataku Burst +3. Na czystym 7.4.0 nie powtarzano tych rzutów w Foundry. SHA całej instalacji nie zostało niezależnie potwierdzone. Wcześniej potwierdzono serwowany szablon i zachowanie pola z #843.

[Johan zaakceptował ograniczenie edycji do ataków na pojedynczy cel](https://github.com/JohanFalt/Foundry_WoD20/issues/843#issuecomment-7276193231) w odpowiedzi na propozycję zachowania dotychczasowego Spray. Wynik nie wymaga poszerzenia zakresu #843. Po próbie przywrócono wszystkie trzy przełączniki trybów i Ignore pain do stanu wyłączonego, a następnie odczytano zapis.