# Próba obalenia werdyktu Charona dla `159facb`

Moros, 2026-11-28. Werdykt badany: [Odbiór 159facb](foundry-acceptance-pr-001.md#odbiór-159facb) (`dade208`): „PASS. PR-001 jest gotowy do zgłoszenia upstream.”

## Próba 1 — wymiana Splata gestem myszy
- **Twierdzenie (Charon):** PASS dla pierwszej instalacji, A, B, C i starej postaci; „gotowy do zgłoszenia upstream”.
- **Obserwacja:** raport sam podaje, że `drop` dostarczało makro ze zdarzeniami DOM, a „próba przeciągnięcia myszą zarejestrowała początek gestu, ale nie dostarczyła fizycznego `drop` do karty”. Własnego pomiaru gestem nie mam: sterowanie komputerem Mandora nie było włączone, klienta V14 w tej sesji nie ma.
- **Werdykt: NIEROZSTRZYGNIĘTA (brak pomiaru).** Nie mam kontrprzykładu. Wyniki A–C dotyczą logiki po `drop`, nie gestu gracza. Dlatego „gotowy do zgłoszenia upstream” jest szersze niż pomiar, dopóki zwykły Item i Splat nie zostaną upuszczone myszą (kontrola gestu + B/A z przeładowaniem).

## Próba 2 — która kopia cechy wygrywa (WORLD / SPLAT)
- **Twierdzenie (opis poprawki `2ebef8e`):** komentarz w `GetCompendiumItem`: „importers fall back to the world item and then to the copy stored in the Splat”; to samo w commicie `2ebef8e`, w [moros-response.md](moros-response.md) (ADV-001: „Importery przechodzą wtedy do świata, a potem do kopii w Splacie”), w d07 (stan PR-001) i w d00 FND-004, kwalifikacja (2).
- **Obserwacja** (`node checks/probe-world-splat.mjs <checkout>`, produkcyjne `ImportAbility`, atrapy Foundry; ten sam wynik na `2ebef8e` i `159facb`):

| Przypadek | UUID w szablonie Splata | UUID przedmiotu świata | Opis, który dostał aktor |
| --- | --- | --- | --- |
| jak TEST-010 C, pak usunięty, w świecie ta sama cecha | `Compendium.world.pr001-source.Item.fqxk2XuoVKLTyb8A` | `Item.fqxk2XuoVKLTyb8A` | **SPLAT** |
| kontrola: szablon wskazuje przedmiot świata | `Item.fqxk2XuoVKLTyb8A` | `Item.fqxk2XuoVKLTyb8A` | WORLD |

- **Przyczyna (VERIFIED code):** krok świata to `game.items.find(e => e.uuid === ability.uuid)` (`drop-helpers.js`, `ImportAbility`, analogicznie Advantage/Feature/Power). UUID z compendium zaczyna się od `Compendium.`, a przedmiot świata ma `Item.<id>` (konwencja Foundry, INFERRED: core nie czytany). Dla odwołania do compendium krok świata nigdy nie trafia, więc wygrywa kopia w Splacie.
- **Werdykt: OBALONE — zbyt szeroki wniosek w opisie poprawki, nie błąd poprawki.** Zachowanie `2ebef8e`/`159facb` (odzyskanie z kopii w Splacie) jest zgodne z pomiarem C. Fałszywe jest zdanie, że przy brakującym paku importer „przechodzi do świata”: dla UUID z compendium przechodzi wprost do kopii w Splacie. To ograniczenie istnieje już w v7.4.0. Werdyktu Charona nie obala, bo C miało 0 pasujących Ability w świecie i nie twierdziło nic o kroku świata.
- **Do poprawienia w opisie:** „przy braku paku importer używa kopii w Splacie; przedmiot świata wygrywa tylko, gdy szablon wskazuje UUID `Item.<id>`”. Zmiana kodu poza zakresem tej próby.
