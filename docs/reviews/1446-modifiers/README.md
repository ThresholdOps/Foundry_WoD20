# Premie do kości Advantage, wartości Advantage i poziomu Sfery

**Rekomendacja dla #1446.** Doliczać premię do puli po rozpoznaniu konkretnej Advantage na PC. Wartość kropek, zasób oraz zapisane `system.roll` pozostają bez zmian. #1447 i #1399 mogą współdzielić format bonusu, lecz wymagają innych miejsc naliczania.

Baza analizy to upstream main WoD20 7.6.0 na [e07a2a7d6331ce0791fabebaf4d24cb7e2c98c7e](https://github.com/JohanFalt/Foundry_WoD20/commit/e07a2a7d6331ce0791fabebaf4d24cb7e2c98c7e). Próby wykonano w Node na kodzie systemu z atrapami Foundry. Sonda liczyła pojedyncze d10 przekazane do `ChatMessage.create`. [Skrypt próby](probe.mjs) · [Zapis odczytów](observations.txt)

## Jak działa obecny Bonus

Samodzielny Item typu Bonus przechowuje rodzaj efektu w `system.type`, klucz celu w `system.settingtype`, wielkość w `system.value`, a aktywność w `system.isactive`. Na innym przedmiocie te same pola należą do wpisu `system.bonuslist[i]`. Arkusz samodzielnego Bonusu zapisuje wybrany klucz. DialogBonus edytuje kopię wpisu i zapisuje zaktualizowaną listę do przedmiotu. Upuszczenie Bonusu na obsługiwany przedmiot kopiuje jego parametry do listy. [Formularz](../../../templates/sheets/bonus-sheet.html#L107) · [Zapis samodzielnego Bonusu](../../../module/items/template/item-sheet.js#L455) · [Zapis listy](../../../module/dialogs/dialog-bonus.js#L269-L300) · [Kopiowanie parametrów](../../../module/scripts/bonus-helpers.js#L115-L135)

BonusHelper przegląda przedmioty aktora. Sumuje aktywne samodzielne Bonusy i aktywne wpisy list zgodne z rodzajem i celem. Przy liście liczy się flaga wpisu; przełączenie przedmiotu może przepisać jego stan do wpisów. [Odczyt wartości](../../../module/scripts/bonus-helpers.js#L1101-L1125) · [Odczyt kości](../../../module/scripts/bonus-helpers.js#L1167-L1192) · [Aktywacja](../../../module/scripts/action-helpers.js#L1146-L1163)

**Kontrola na Dexterity 2.** Samodzielny bonus +1, osadzony +2 i nieaktywny +20 dały dwa różne wyniki na karcie. Dla `attribute_buff` baza wynosiła 2, total 5, a rzut 5k10. Dla `attribute_dice_buff` baza i total wynosiły po 2, a rzut również 5k10. Pierwszą premię dodaje calculateTotals do wartości efektywnej. Drugą dodaje dialog do składnika puli. Typ wartości obsługuje także kategorię Atrybutów, a typ kości wskazuje pojedynczy Atrybut. [Totals](../../../module/scripts/totals.js#L10-L23) · [Dialog rzutu](../../../module/dialogs/dialog-generalroll.js#L286-L300)

## Porównanie trzech zgłoszeń

| Zgłoszenie | Miejsce działania i dowód z kodu | Wynik lokalnej próby |
|---|---|---|
| [#1446 — kości Advantage](https://github.com/JohanFalt/Foundry_WoD20/issues/1446) | Kliknięcie na karcie prowadzi do GeneralRoll w trybie noability. API rollAdvantage ma własną ścieżkę. W obu polach mocy PC Ability ma pierwszeństwo przed Advantage, a Renown ma własny odczyt. Premia należy do rozpoznanego składnika przed zsumowaniem puli. Dodanie jej także do system.roll lub ponownie w DiceRoller policzyłoby ją dwukrotnie. [Karta](../../../module/dialogs/dialog-generalroll.js#L192-L298) · [API](../../../module/actor/api-handler.js#L259-L330) · [Oba pola mocy](../../../module/dialogs/dialog-power.js#L345-L410) | Kontrolnie wpisałem conscience jako cel istniejącego attribute_dice_buff +2. Helper znalazł +2. Conscience 4 rzuciła 4k10 z karty i API, a z Wits 3 wyszło 7k10 w obu kolejnościach. Samo rozszerzenie selektora nie wystarczy. |
| [#1447 — wartość Advantage](https://github.com/JohanFalt/Foundry_WoD20/issues/1447) | Zgłoszenie podaje Blood Pool jako przykład. Nie rozstrzyga, czy zmienić aktualną krew (temporary), pojemność (max), czy obie wartości. Na PC generacja wyznacza max i perturn. Przy rozbieżności kod kolejkuje aktualizację Itemu obejmującą też temporary. Legacy przelicza pola na aktorze. [PC](../../../module/actor/data/wod-actor-base.js#L1135-L1165) · [Wysłanie zapisów](../../../module/actor/data/wod-actor-base.js#L573) · [Legacy](../../../module/actor/data/wod-actor-base.js#L1056-L1091) | PC 14. pokolenia: 8/8 → 8/10; sztuczne 12/12 → 10/10 z obniżeniem krwi w kolejce zapisu; 8/10 → 8/10, kolejka pusta. Próba badała dane przekazane do zapisu. Wstawienie premii do bazowego max grozi utratą nadwyżki. |
| [#1399 — relikt +1 Prime](https://github.com/JohanFalt/Foundry_WoD20/issues/1399) | Autor chce jednej kropki we wskazanej Sferze. Karta PC czyta Sphere.system.value, legacy actor.system.spheres.prime.value. Efektywny poziom potrzebny jest na karcie i przy wyborze poziomu efektu w dialogu. Osobną decyzją jest próg specjalizacji. Rota przechowuje wymagany poziom efektu, a wielkość puli pochodzi z Arete. [Karta PC](../../../templates/actor/parts/power_spheres.hbs#L24-L37) · [Karta legacy](../../../templates/actor/parts/mage/spheres.html#L13-L20) · [Dialog](../../../templates/dialogs/dialog-aretecasting.hbs#L7-L40) · [Rzut](../../../module/dialogs/dialog-aretecasting.js#L494-L536) | Zarówno na PC, jak i legacy, dla Arete 3 i magii koincydentalnej wybranie Prime 2 dało trudność 5 i 3k10. Prime 3 dało trudność 6 i nadal 3k10. Porównałem dwie bazowe oceny Sfery. Relikt ma udostępnić wyższy poziom. |

## Najmniejsza pierwsza poprawka #1446

Proponuję jeden nowy typ `advantage_dice_buff` w obu edytorach Bonusu. Pole `settingtype` przechowuje `Advantage.system.id`; etykieta służy do wyświetlania. Wspólne dla trzech zgłoszeń mogą być format wpisu, kontrolka wyboru i wyszukanie aktywnych bonusów po typie i ID. Lista celów zależy od efektu. Obecny rejestr ze Splatów zawiera tylko renown, virtue i huntervirtue. Nie obejmuje Blood Pool, własnej Advantage MG ani Sfer. Na PC źródłem celów są właściwe dokumenty aktora. Dla Itemu bez aktora potrzebny jest katalog właściwego typu. Nieudany odczyt katalogu nie powinien kasować zapisanego ID. Istniejące bonusy nie wymagają migracji. [Rejestr](../../../module/scripts/wodsetup.js#L9-L32) · [Rozpoznawanie Advantage na PC](../../../module/actor/api-handler.js#L572-L599)

### Kryteria odbioru

1. PC, Conscience 4 i aktywne +2: 6k10 z karty i API, z Wits 3 po 9k10 w obu kolejnościach. Ponowne otwarcie dialogu nie zwiększa wyniku. Wyłączenie premii przywraca 4 i 7 kości. Roll, permanent i temporary pozostają bez zmian.
2. Samodzielny Bonus i równoważny wpis na przedmiocie dają taki sam wynik. Przy obu źródłach sumują się tylko aktywne wpisy. Po zmianie etykiety, zapisie i F5 nadal działa ten sam cel.
3. Przy Wits 3 istniejąca Conscience 0 z +2 daje 5k10. Brak Conscience daje 3k10 i dotychczasowe oznaczenie braku. Ability o tym samym ID nie dostaje premii Advantage. Na bazie oba przypadki, zero i brak, dały po 3k10 z różnymi podpisami.
4. Pierwsza wersja obejmuje zwykły rzut Advantage na PC oraz jej użycie w obu polach DialogPower. Zachowuje useroll, reguły wyznaczenia składnika i zachowanie legacy. Legacy wymaga osobnego mapowania, m.in. dla Cnót zagnieżdżonych w advantages.virtues.

**Do uzgodnienia:** czy ta sama Advantage użyta dwukrotnie otrzymuje premię raz na rzut czy raz na wystąpienie; czy obejmować specjalne rzuty takie jak casting Arete. Dla #1447 trzeba ustalić los nadwyżki po zdjęciu przedmiotu. Dla #1399 — możliwość odblokowania Sfery od zera, przekroczenia maksimum i uzyskania specjalizacji.

### Odtworzenie pomiarów

Z katalogu głównego tej gałęzi, w Node 24:

```sh
node docs/reviews/1446-modifiers/probe.mjs
node --test --test-isolation=none tests/attribute-category-bonus.test.mjs tests/bonus-helpers.test.mjs tests/high-generation-blood-pool.test.mjs tests/virtue-slot-labels.test.mjs tests/mage-spell-reroll.test.mjs
```

Wynik pięciu zestawów w analizie: **61/61 PASS**. Odczyty d10 pochodzą z produkcyjnych ścieżek z atrapą ChatMessage. F5 i interakcja z formularzem pozostają do sprawdzenia w pełnym Foundry.
