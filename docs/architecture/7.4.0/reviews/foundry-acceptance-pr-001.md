# PR-001 — ręczny odbiór w Foundry V14 (TEST-010)

Cel: potwierdzić w prawdziwym Foundry, że wymiana Splata na `fix/splat-replacement` (`2ebef8e`) kończy się pełną instalacją, także gdy pak źródłowy jest niedostępny, i że anulowanie niczego nie zmienia. Czas: ok. 20 minut. Wynik wpisz w tabeli na końcu.

## Przygotowanie (raz)
1. **Kopia świata.** W menu Setup zrób kopię świata testowego albo nowy świat na systemie WoD20. Nie testuj na kampanii.
2. **Kod z forka.** Zrób kopię zapasową katalogu `Data/systems/worldofdarkness`. Podmień jego zawartość na gałąź `fix/splat-replacement` z `ThresholdOps/Foundry_WoD20` (np. `git clone -b fix/splat-replacement …` albo ZIP gałęzi). Uruchom Foundry i sprawdź w Setup, że system ma wersję 7.4.0.
3. **Aktor.** Utwórz aktora PC „PR001-test”. Upuść na niego Splat **Vampire [modern]** z compendium Splats. Dodaj mu jeden zwykły Item (np. broń) i zanotuj liczbę Itemów (karta albo konsola: `game.actors.getName("PR001-test").items.size`).
4. **Kopia aktora.** Prawy klik na aktorze → Duplicate. Każdy scenariusz wykonuj na świeżym duplikacie, nie na oryginale.
5. Otwórz konsolę przeglądarki (F12) przed każdym scenariuszem.

## Scenariusz A — zwykła wymiana (Vampire → Werewolf)
1. Na duplikat upuść **Werewolf [modern]** z compendium Splats. Potwierdź okno zamiany.
2. **Oczekiwane:** brak błędów w konsoli; na aktorze jest dokładnie jeden Splat (Werewolf); broń została; karta ma wygląd wilkołaka; `actor.system.settings.splat === "werewolf"`; są przewagi Rage/Gnosis i formy.
3. Kontrola: `const a = game.actors.getName("<duplikat>"); a.items.filter(i => i.type === "Splat").map(i => i.name); a.system.settings.splat`

## Scenariusz B — anulowanie
1. Na nowy duplikat upuść Werewolf i w oknie wybierz **No**.
2. **Oczekiwane:** aktor bez zmian: Splat Vampire, ta sama liczba Itemów, `settings.splat === "vampire"`.

## Scenariusz C — niedostępny pak (ADV-001)
1. Utwórz compendium świata typu Item, np. „PR001 source”, i włóż do niego jedną nową Ability, np. „Test Talent” (id `testtalent`).
2. Zaimportuj Splat Werewolf do świata (prawy klik w compendium → Import), otwórz go i dodaj do niego Ability „Test Talent” **z tego compendium**. Jeśli karta Splata tego nie przyjmuje, zrób to w konsoli:
   ```js
   const s = game.items.getName("Werewolf [modern]");
   const src = (await game.packs.find(p => p.title === "PR001 source").getDocuments())[0];
   const copy = src.toObject(); copy.uuid = src.uuid;
   await s.update({ "system.abilities": [...s.system.abilities, copy] });
   ```
3. **Usuń compendium „PR001 source”**. Splat w świecie wskazuje teraz na pak, którego nie ma.
4. Na nowy duplikat upuść ten Splat z katalogu Items i potwierdź.
5. **Oczekiwane na `2ebef8e`:** w konsoli ostrzeżenie `WoD | Installing Splat | Compendium world.… not found.` i żadnego wyjątku; instalacja kończy się jak w A; jest Ability „Test Talent” (z kopii w Splacie); broń została.
6. **Kontrola negatywna (opcjonalna):** ten sam krok na `16c817a` daje `TypeError` przy `getDocuments`, stary Splat i puste Ability są już usunięte, a nowy się nie instaluje. To jest błąd, który `2ebef8e` naprawia.

## Wynik
| Scenariusz | PASS / FAIL | Uwagi (błędy konsoli, brakujące Itemy) |
| --- | --- | --- |
| A — wymiana | BLOCKED / NOT RUN | 2026-11-28. Po zestawieniu tunelu `/api/status` zwróciło Foundry 14.370 i WoD20 7.3.2. Git blob serwowanego `module/scripts/drop-helpers.js` to `062e1b9e4cd2ea50f17ec5e6242dc7af28d49c30`. W `2ebef8e` jest to `c81f1df3088e79345acb584a3755a9f3dd125543`. Próba wymiany oczekuje na instalację badanego kodu w kopii świata. |
| B — anulowanie | BLOCKED / NOT RUN | Ten sam warunek wersji. Nie otwarto dialogu zamiany i nie zmierzono stanu duplikatu. |
| C — niedostępny pak | BLOCKED / NOT RUN | Ten sam warunek wersji. Nie utworzono testowego kompendium ani nie wykonano importu na duplikacie. |

Po teście przywróć katalog systemu z kopii zapasowej. Poza zakresem tego odbioru: odrzucenie zapisu przez serwer po usunięciu (RSK-018), drugi klient, aktorzy tokenowi.
