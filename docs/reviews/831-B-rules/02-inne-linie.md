# 02. Inne linie: znaczenia „Conviction” i podobnych nazw

Podręczników Demon: The Fallen i Hunter: The Reckoning nie ma w folderze WoDv20, więc **reguły tych linii są UNKNOWN**. Poniższe ustalenia o tym, czym te cechy są w systemie WoD20, pochodzą z danych i kodu na `3d598d9` (VERIFIED jako stan systemu, nie jako reguła gry).

## 1. Cztery różne rzeczy o nazwie „Conviction”

| # | Linia | Gdzie w danych | Klucz | Zakres | `useroll` (PC) | Status |
|---|---|---|---|---|---|---|
| C-V | Vampire (Ścieżka) | PC: Advantage `id: conscience` z `label: wod.advantages.virtue.conviction`; legacy: `advantages.virtues.conscience.label` | **`conscience`** | 0–5 | true | VERIFIED |
| C-D-PC | Demon, PC | Advantage „Virtue - Conviction”, `id: conviction`, `group: virtue` (paczka `advantages`, `EUmjeSPWW4uh3Jht`), w 23 Splatach (22 Demon i Thrall) | **`conviction`** | 0–5 | true | VERIFIED |
| C-D-L | Demon, legacy | `advantages.virtues.selfcontrol.label = wod.advantages.virtue.conviction` (`create-helpers.js:634, 652`, `migration.js:1072`) | **`selfcontrol`** | 0–5 | n/d | VERIFIED |
| C-H | Hunter | PC: Advantage „Conviction”, `id: conviction`, `group: ""`, `label: wod.advantages.virtue.conviction`, `max: 10`, `useroll: false`, `roll: 0` (`F175PqW4I7CnP5s1`, Splat Hunter [modern]); legacy: `advantages.conviction` (`template.json`, szablon `hunter`, `label: wod.advantages.conviction`, max 10) | **`conviction`** | 0–10 | **false** | VERIFIED |

Wniosek: ta sama nazwa wskazuje na trzy różne klucze, a ten sam klucz `conviction` na dwie różne cechy (Demon i Hunter). VERIFIED.

Pozostałe linie: Werewolf, Mage, Changeling, Wraith, Mummy nie mają w danych cech Conviction ani Instinct. Mortal i Ghoul mają Conscience/Self-Control/Courage (szablon `mortal`, Splat Ghoul). VERIFIED (przeszukanie `template.json`, `config.js`, paczek `advantages` i `splats`). Szablon `mortal` dziedziczą wszystkie typy legacy, także Hunter i Demon, więc każdy aktor legacy ma pola `advantages.virtues.conscience/selfcontrol/courage`. VERIFIED.

## 2. Kolizje semantyczne

| ID | Kolizja | Skutek | Status |
|---|---|---|---|
| K-1 | Pozycja selektora „Conviction” ma wartość `conscience`. U wampira to poprawne miejsce. U Demona `conscience` to jego Conscience, czyli **inna Cnota** niż Conviction. | Autor wybiera „Conviction” dla Demona, rzut bierze Conscience Demona. | VERIFIED (Node, 03 §4) |
| K-2 | Na legacy Demonie Conviction siedzi w miejscu `selfcontrol`. Pozycje „Self-Control” i „Instinct” rzucają jego Conviction. | Wynik liczbowy „przypadkiem” daje Conviction, ale tylko na legacy. | VERIFIED (Node) |
| K-3 | Ten sam zapisany Item zachowuje się różnie na PC i legacy Demonie: `selfcontrol` daje Conviction (legacy) albo 0 (PC); `conviction` daje 0 (legacy) albo Conviction (PC, tylko dice1). | Brak przenośności mocy między arkuszami Demona. | VERIFIED (Node) |
| K-4 | Klucz `conviction` znaczy Cnotę Demona (0–5) i pulę Łowcy (0–10). | Moc zapisana jako `conviction` na Łowcy rzuca jego pulę Conviction. Czy to poprawne, zależy od reguł HtR. | VERIFIED (dane), UNKNOWN (reguły) |
| K-5 | Etykieta „Conviction” jest jednakowa we wszystkich językach dla `wod.advantages.virtue.conviction` (wampir, Demon, PC Hunter) i `wod.advantages.conviction` (legacy Hunter): de „Überzeugung”, es „Convicción”, it „Convinzione”, pt-BR „Convicção”, fr i uk „Conviction”. | Użytkownik nie odróżni cech po nazwie. | VERIFIED (`lang/*.json`) |

**Kolizje techniczne:** K-1 do K-4 są skutkiem jednego założenia: selektor zakłada model wampira (dwa miejsca + Courage) dla każdego właściciela. Moce typu `disciplinepower`, `power`, a od 831-A także `combination`, oraz Other Trait z `hasvirtue` pokazują te same pozycje każdemu właścicielowi. VERIFIED (`power-roll.js:125-131, 159-168, 264-271`).

## 3. Co to znaczy dla 831-B

- Demon nie korzysta z mocy wampira w zwykłej grze. Ścieżki, którymi problem do niego dociera, to Other Trait (legacy i PC) i generyczny `power`. Moce Lore (`wod.types.lorepower`) nie mają pozycji Cnót w selektorze. VERIFIED (kod), INFERRED (że to rzadkie).
- Hunter: Conviction na PC daje dziś 0 kości w każdym kontekście, bo `useroll=false` i `roll: 0` z paczki. To ten sam mechanizm co #1540 (Cnoty Łowcy) i #1543 (Renown). VERIFIED (Node). Na legacy `advantages.conviction.roll` nie jest przeliczane w żadnym miejscu kodu poza starą migracją (`migration.js:185-200`). Wartość rzutu na legacy jest więc HYPOTHESIS (prawdopodobnie 0 albo stara wartość; próba Node ustawia ją ręcznie na 6).
- **Rekomendacja:** w 831-B nie utożsamiać Conviction wampira z Conviction Demona ani Łowcy. Demon (K-1..K-3) i Hunter (K-4, `roll` = 0) to osobne zgłoszenia, każde po potwierdzeniu w Foundry i po decyzji Mandora. 831-B nie powinno ich pogorszyć (05, AC-7).
