# 03. Architektura WoD20: dane, selektory, rozstrzyganie puli

Baza `3d598d9`. Numery linii z tej bazy. Pomiary: `probe-831B.test.mjs` (Node 22, atrapy `tests/helpers`), wyniki w `probe-output-*.txt`. Na `686a18a` (831-A) pule i tytuły kart są identyczne co do znaku; różnią się tylko listy Combination (§3.3). VERIFIED.

## 1. Model danych

### 1.1 Legacy (Vampire, Mortal, Demon, Hunter, ...)

- Szablon `mortal` (dziedziczony przez wszystkie typy legacy) ma `advantages.virtues.{conscience, selfcontrol, courage}` z polami `permanent`, `roll`, `max`, `label`. VERIFIED (`template.json:829-850`).
- Wybór Cnoty to **zmiana etykiety miejsca**: `settings_attribute.html:85-99` daje dwa selektory `system.advantages.virtues.conscience.label` ∈ {`virtue.conscience`, `virtue.conviction`} i `...selfcontrol.label` ∈ {`virtue.selfcontrol`, `virtue.instinct`} (`select-helpers.js:883-891`). Klucz miejsca się nie zmienia. VERIFIED.
- `roll` liczy `_handleVampireCalculations` (`wod-actor-base.js:1018-1027`) dla każdego aktora z `haspath`, `hasbloodpool` albo `hasvirtue`, także Demona i Łowcy. VERIFIED.
- Demon legacy: przy tworzeniu i w migracji 3.2.9 etykieta miejsca `selfcontrol` = `virtue.conviction`. VERIFIED (`create-helpers.js:634, 652`; `migration.js:1068-1073`).

### 1.2 PC

- Cnoty to Itemy `Advantage` z paczki `advantages`, dodawane przez Splat. Vampire (wszystkie epoki) i Ghoul: `conscience`, `selfcontrol`, `courage`, `path`. Demon i Thrall: `conscience`, `conviction`, `courage` (bez `selfcontrol`). Hunter: `conviction` (inna cecha, 02 §1) i Cnoty Łowcy. VERIFIED (odczyt LevelDB paczek `advantages` i `splats`).
- Arkusz Itemu `advantage-sheet.hbs:23-44`: dla `id: conscience` i `id: selfcontrol` etykieta to select z tymi samymi dwiema opcjami co legacy; dla innych Cnót (np. `conviction` Demona) pole tekstowe. Na PC wampirze zmiana Drogi = zmiana `system.label` tego samego Itemu. VERIFIED.
- Mapa `system.advantages` aktora PC jest budowana z Itemów (klucz `system.id`); `api.getAdvantage(id)` szuka Itemu po `system.id`, potem po `_id`, a przy braku zwraca `false`. VERIFIED (`api-handler.js:572-602`).

### 1.3 Wspólny wniosek

Oba modele (PC i legacy) zapisują Cnotę wampira jako **miejsce z etykietą**. To odpowiada podręcznikowi (01 §1). INFERRED.

## 2. Zapis mocy

- Moc przechowuje tylko `system.dice1` i `system.dice2` (napis). Nie ma pola na etykietę ani na „konkretną Cnotę”. VERIFIED (`power_rollable.html`, `{{selectOptions ... selected=data.system.dice1}}`).
- W systemowych paczkach **żadna** moc nie ma `dice1`/`dice2` ∈ {conscience, selfcontrol, courage, conviction, instinct, path, mercy, vision, zeal} (33 paczki). Kompatybilność dotyczy więc tylko danych światów i kompendiów użytkowników. VERIFIED (odczyt LevelDB), skala w światach UNKNOWN.

## 3. Selektory (`module/scripts/select/power-roll.js`)

### 3.1 Bloki statyczne

Trzy identyczne bloki: dice1 Other Trait z `hasvirtue` (l. 125-131), dice1 `disciplinepower`/`power` (l. 162-167), dice2 `disciplinepower`/`power` (l. 266-271):

```
{ value: "conscience",  label: Conscience }
{ value: "conscience",  label: Conviction }
{ value: "selfcontrol", label: Self-Control }
{ value: "selfcontrol", label: Instinct }
{ value: "courage",     label: Courage }
```

VERIFIED. Dwie pozycje o tej samej wartości różnią się tylko etykietą. Wybór etykiety nie trafia do danych. VERIFIED.

### 3.2 Doklejanie Zalet PC

- dice1, Item na PC: dopisuje Zalety z `useroll=true`, których `system.id` nie ma jeszcze na liście (l. 170-188). U Demona PC dochodzi więc `conviction` (Conviction Demona) jako szósta pozycja w grupie Zalet. W dice2 tego nie ma. VERIFIED (Node).
- Other Trait na PC: dopisuje **wszystkie widoczne** Zalety (l. 94-99), a potem, przy `hasvirtue`, jeszcze blok statyczny. Na PC wampirze lista ma wtedy trzy pozycje o wartości `conscience` (własna etykieta aktora, „Conscience”, „Conviction”). VERIFIED (Node).
- Item bez aktora (kompendium, świat): tylko bloki statyczne. Autor nie widzi Cnót właściciela. VERIFIED.

### 3.3 Po 831-A (`686a18a`)

Combination dostaje te same bloki statyczne w dice1 i dice2, więc duplikaty przechodzą także na Combination. Na PC Demonie dice1 Combination ma również doklejone `conviction`. VERIFIED (Node, diff wyników).

### 3.4 Wyświetlenie zapisanego wyboru

- Przeglądarka: `<select>` z dwiema opcjami `selected` o tej samej wartości pokazuje **ostatnią**. Zapisane `conscience` wyświetla się jako „Conviction”, zapisane `selfcontrol` jako „Instinct”, niezależnie od tego, co wybrał autor. VERIFIED (Chromium/Playwright, `select-duplicate-values.cjs`, przy założeniu że oba `<option>` mają atrybut `selected`).
- Czy `selectOptions` Foundry 14 oznacza `selected` wszystkie opcje o pasującej wartości: HYPOTHESIS (kod Foundry nie jest w repozytorium). Jeśli oznacza tylko pierwszą, formularz pokaże zawsze „Conscience”/„Self-Control”. W obu wariantach wybór autora ginie po ponownym otwarciu. INFERRED. Do potwierdzenia scenariuszem F-1 (05 §5).

## 4. Rozstrzyganie puli (`module/dialogs/dialog-power.js`)

Kolejność gałęzi dice1 (l. 331-369): Path → custom → Art → Atrybut → PC: Ability, potem `getAdvantage` → legacy Ability → `advantages[x].roll` → PC virtue group → legacy `advantages.virtues[x]`. dice2 analogicznie (l. 372-406), bez gałęzi `advantages[x]` legacy. VERIFIED.

- Wartość i **nazwa na karcie** pochodzą od właściciela: PC `advantage.system.roll` i `label`, legacy `virtues[x].roll` i `label`. Wybór etykiety w formularzu nie ma wpływu. VERIFIED.
- Brak cechy: gałąź nic nie ustawia. Składnik = 0, a w tytule karty **znika** („Manipulation (3)” zamiast „… + X (0)”). Sama brakująca cecha daje tytuł „ (0)”. Bez ostrzeżenia. VERIFIED (Node).

### 4.1 Wyniki (Manipulation 3 + X / sama X, tytuł przy samej X)

| Aktor | `conscience` | `selfcontrol` | `courage` | `conviction` | `instinct` |
|---|---|---|---|---|---|
| PC wampir Humanity (4/3/2) | 7 / 4 „conscience (4)” | 6 / 3 „selfcontrol (3)” | 5 / 2 „courage (2)” | 3 / 0 „ (0)” | 3 / 0 „ (0)” |
| PC wampir Ścieżka (Conv 2, Inst 5) | 5 / 2 „conviction (2)” | 8 / 5 „instinct (5)” | 5 / 2 „courage (2)” | 3 / 0 „ (0)” | 3 / 0 „ (0)” |
| PC Demon (Consc 2, Conv 4, Cour 3) | 5 / 2 „conscience (2)” | **3 / 0 „ (0)”** | 6 / 3 „courage (3)” | 7 / 4 „conviction (4)” | 3 / 0 „ (0)” |
| PC Hunter (Conviction perm 6, roll 0) | 3 / 0 „ (0)” | 3 / 0 „ (0)” | 3 / 0 „ (0)” | **3 / 0 „conviction (0)”** | 3 / 0 „ (0)” |
| legacy wampir Humanity | 7 / 4 | 6 / 3 | 5 / 2 | 3 / 0 | 3 / 0 |
| legacy wampir Ścieżka | 5 / 2 „conviction (2)” | 8 / 5 „instinct (5)” | 5 / 2 | 3 / 0 | 3 / 0 |
| legacy Demon (Conv w `selfcontrol`) | 5 / 2 „conscience (2)” | **7 / 4 „conviction (4)”** | 6 / 3 | 3 / 0 „ (0)” | 3 / 0 |
| legacy Hunter (`advantages.conviction.roll` = 6 ustawione ręcznie) | 3 / 0 | 3 / 0 | 3 / 0 | 3 / **6** (tylko dice1) | 3 / 0 |

Etykiety skrócone (bez `wod.advantages.virtue.`); atrapa `localize` zwraca klucz. VERIFIED (Node, oba SHA).

### 4.2 Ocena względem intencji autora mocy bez właściciela

| Intencja autora | Co zapisuje system | Wynik u właściciela | Ocena |
|---|---|---|---|
| „Manipulation + Self-Control/Instinct” (Drawing Out the Beast) | `selfcontrol` | wampir: jego Self-Control albo Instinct, z właściwą nazwą | **zgodne z V20 s. 315** (VERIFIED) |
| Autor wybrał „Instinct”, bo tak opisuje moc dodatek | `selfcontrol` | jak wyżej | mechanicznie zgodne; wybór etykiety utracony (INFERRED: bez skutku dla puli) |
| „sama Conscience, tylko dla Conscience” (Eye of Unforgiving Heaven) | `conscience` | wampir na Ścieżce rzuca Conviction | **niezgodne z DA s. 314**, ale to warunek użycia, którego system nie modeluje dla żadnej mocy (831-A §4) |
| Moc Demona z jego Conviction, Item bez aktora | brak pozycji `conviction`; „Conviction” = `conscience` | Demon: Conscience | **niezgodne** (K-1) |

### 4.3 Zmiana Drogi

Zmiana etykiety miejsca (PC: `system.label` Itemu; legacy: `virtues.*.label`) nie dotyka zapisanych mocy. Następny rzut bierze nową nazwę i aktualną wartość. Zgodne z 01 §4. VERIFIED (Node: te same moce na „Humanity” i „Ścieżka” dają odpowiednio 4/3 i 2/5 z nowymi nazwami).

### 4.4 Lokalizacja i własne etykiety MG

- Nazwa na karcie = `localize(label właściciela)`. Dla miejsc `conscience`/`selfcontrol` etykieta jest zawsze jednym z czterech kluczy (select), więc działa w 7 językach. VERIFIED (`lang/*.json`, wszystkie klucze obecne; `uk.json` ma tekst angielski).
- Własny tekst MG jest możliwy tylko dla Cnót bez selecta (np. `conviction` Demona na PC). `localize` zwraca go bez zmian. VERIFIED (kod), Foundry NOT RUN.
- Selektor mocy pokazuje zawsze etykiety systemowe, nie etykietę właściciela. VERIFIED.

## 5. Elementy poza pulą mocy, które już rozróżniają Cnoty

- Ikona szału na arkuszu legacy Vampire tylko gdy `selfcontrol.label == virtue.selfcontrol` (`macro_icons.html:15-18`): system już wie, że Instinct ma inną mechanikę szału (01 §5). VERIFIED.
- `dialog-checkfrenzy.js:218, 245` rzuca miejscem `selfcontrol` niezależnie od etykiety. Poza 831-B. VERIFIED (kod).
- `dialog-generalroll.js:195`: rzut Cnotą z arkusza legacy przez klucz miejsca i etykietę właściciela. Ten sam model. VERIFIED (kod).
