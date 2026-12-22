# Weryfikacja kontraktu #1446 — kości Advantage na PC

**Werdykt: GOTOWE DO WDROŻENIA.** Sprawdzona baza to [upstream main, e07a2a7d6331ce0791fabebaf4d24cb7e2c98c7e](https://github.com/JohanFalt/Foundry_WoD20/commit/e07a2a7d6331ce0791fabebaf4d24cb7e2c98c7e). Wariant B jest wykonalny. Wystarczy istniejące tekstowe pole `settingtype`. Do odbioru warto dodać przypadek niejednoznacznego celu oraz próbę dwóch niezależnych wpisów przy dwukrotnym użyciu tej samej Zalety. [Pierwsza analiza i sonda bazowa](README.md)

## Tożsamość celu i zapis

**Node, rzeczywista paczka Advantages.** Conviction Demona ma `group="virtue"`, a zasób Łowcy `group=""`. Oba mają `system.id="conviction"`. Para grupa + ID rozróżnia ten przypadek także po zmianie etykiety na „Wiara”. Nie jest jednak identyfikatorem uniwersalnym. W tej samej paczce są cztery dokumenty `faith` z pustą grupą, w tym trzy z `useroll=true`.

**Reguła do kontraktu.** Dla nowego typu zapisywać kwalifikowany cel. Brak grupy i pustą grupę normalizować jednakowo. Gdy para nie wskazuje jednoznacznego celu, użyć potwierdzonego odwołania do dokumentu źródłowego, jeżeli jest dostępne. Import ze Splatu zapisuje takie odwołanie w `system.settings.itemuuid`. Jeśli celu nadal nie da się rozróżnić, edytor ma wymagać doprecyzowania. Już zapisany niejednoznaczny bonus daje zero dodatkowych kości; sam rzut zachowuje wynik bazowy. [Import Advantage](../../../module/scripts/drop-helpers.js#L1608-L1619)

**Node, oba edytory.** Przykładowy kwalifikator `["virtue","conviction"]` przeszedł przez `_setAttribute` samodzielnego Bonusu oraz `_actionForm` i `_saveForm` wpisu osadzonego. Obie ścieżki zachowały identyczny tekst po odczycie JSON. Zachowała go również konwersja Bonusu do `bonuslist`. To pomiar danych przekazanych do zapisu z atrapą dokumentu. Nowy selektor, walidacja po zmianie typu i trwałość po F5 wymagają odbioru na kandydacie. [Arkusz Bonusu](../../../module/items/template/item-sheet.js#L440-L458) · [Edytor wpisu](../../../module/dialogs/dialog-bonus.js#L269-L297)

## Jedno naliczenie na rzut

Jeden mechanizm w `BonusHelper` powinien dostać dokumenty Advantage faktycznie użyte w rzucie, usunąć powtórzenia tych dokumentów i raz zsumować pasujące aktywne wpisy obu rodzajów. Dwa identycznie nazwane bonusy albo dwa wpisy tej samej listy pozostają niezależne. Każde przeliczenie dialogu odtwarza sumę od podstaw. Naliczenie nie zmienia kropek, zasobów ani zapisanego `system.roll`.

| Wejście PC | Minimalne miejsce wpięcia |
|---|---|
| Karta | W `DialogGeneralRoll`, po rozpoznaniu Advantage w `noability`, również dla Willpower w trybie 5th. Wyświetlenie i zatwierdzenie używają tej samej sumy. [Kod](../../../module/dialogs/dialog-generalroll.js#L192-L275) |
| API | W `actor.api.rollAdvantage`, po obecnych kontrolach typu, widoczności i `useroll`, przy budowie `numDices`. Jawne `options.bonus` pozostaje osobnym dodatkiem. [Kod](../../../module/actor/api-handler.js#L259-L311) |
| Oba pola mocy | Zebrać dokumenty przy rozwiązywaniu obu składników, uwzględniając osobne gałęzie `path`. Naliczyć wspólną sumę raz. Jeśli istniejący resolver wybrał Ability, ten slot nie przekazuje Advantage. [Rozwiązanie pól](../../../module/dialogs/dialog-power.js#L345-L410) · [Suma puli](../../../module/dialogs/dialog-power.js#L1193) |
| Szał | W `_checkFrenzy` użyć dokumentu Self-Control u Wampira albo Rage u Wilkołaka. U Wampira najpierw doliczyć premie, potem zastosować obecny limit aktualnej krwi. [Kod](../../../module/dialogs/dialog-checkfrenzy.js#L214-L273) |
| Casting Arete | W `_castSpell`, przy budowie puli PC z Arete i `areteModifier`. Zachować wybór poziomu Sfery, trudność i zasadę ponowienia rzutu ze snapshotu. [Kod](../../../module/dialogs/dialog-aretecasting.js#L494-L545) |

## Odczyty bazowe i kryteria odbioru

- **Baza, Node, d10 przekazane do czatu.** Willpower 5 dała 5k10 z karty i API, z Wits 3 po 8k10 w obu kolejnościach, a Willpower + Willpower dało 10k10 po trzech przeliczeniach dialogu. Osobna próba API z jawnym `options.bonus=2` dała 7k10. Na kandydacie pojedynczy aktywny wpis +2 ma dać odpowiednio 7, 10 i 12k10. Willpower + Willpower z dwoma niezależnymi wpisami +2 i +1 ma dać **13k10**.
- **Kolizja, Node.** Na syntetycznym PC z oboma dokumentami `conviction` odwrócenie ich kolejności zmieniło bazowy rzut Conviction + Wits z 5k10 (`Resource (2)`) na 8k10 (`Wiara (5)`). Bonus musi sprawdzać dokument wybrany przez ścieżkę rzutu. Ponowne szukanie po samym napisie `conviction` może nagrodzić inną cechę. API wywołane po dokumentowym ID Cnoty rzuciło 5k10. Wywołanie po ID zasobu z `useroll=false` zostało odrzucone.
- **Zero, brak, nieaktywny wpis.** Istniejąca Zaleta 0 z +2 ma wnieść 2 kości. Brak dokumentu i nieaktywny bonus nie zwiększają puli. Osobno sprawdzić, czy Ability o tym samym ID nie przejmuje premii. Zmiana samej etykiety, zapis i F5 mają zachować cel; zmiana typu ma wymagać właściwego celu.
- **Szał i Arete.** Self-Control 4, premia +2, krew 10: oczekiwane 6k10. Te same dane przy krwi 4: oczekiwane 4k10. Przy Arete 3 z +2 i Prime 2 oczekiwane 5k10, Prime nadal 2 i dotychczasowa trudność. Samo naliczenie premii nie wymaga zapisu Actor/Item. Dotychczasowe skutki rzutu, np. zmiana stanu szału, pozostają dozwolone.
- **Kontrole regresji.** Samodzielny Bonus i równoważny wpis na przedmiocie mają dać ten sam wynik, również po ponownym otwarciu lub przeliczeniu dialogu. Legacy, premie do wartości Advantage (#1447) i kropki Sfer (#1399) pozostają poza zakresem.

**Granica dowodu.** Sześć bazowych zestawów Node uruchomionych w osobnych procesach dało **71/71 PASS**. Były to testy attribute-category-bonus, bonus-helpers, high-generation-blood-pool, virtue-slot-labels, mage-spell-reroll i frenzy-blood-pool-limit. We wspólnym procesie wynik wyniósł 70/71; padła asercja podpisu limitu krwi na czacie. Nowej funkcji nie wdrażano. Odczyty po F5 i pule z aktywnym `advantage_dice_buff` pozostają kryteriami do sprawdzenia w pełnym Foundry.
