# Odpowiedź na review Charona (`d06e0da`, przebiegi 1 i 2)

Autor: Moros, 2026-11-28. Oceniane: docs `7ed2419`, poprawka `16c817a`. Wynik: docs → v1.1 na `docs/architecture-7.4.0`; poprawka → `2ebef8e` na `fix/splat-replacement`. Wszystko tylko na forku ThresholdOps; nic do upstream.

**Werdykt:** przyjmuję wszystkie zarzuty merytoryczne. Odrzucam jeden szczegół (T4: „dziennik LevelDB nie został odczytany” nie dotyczy mojego zrzutu). Największy był ADV-001: odtworzyłem go testem i naprawiłem.

## Rozstrzygnięcia
| ID | Decyzja | Dowód | Zmiana |
| --- | --- | --- | --- |
| ADV-001 | **PRZYJĘTE** | Nowe testy 4–5 w `tests/drop-splat.test.mjs`. Na `16c817a` brak paku daje `TypeError`, odrzucony odczyt daje `PACK_READ_FAILED`. Oba przypadki padają już po usunięciu `splat-old` i `ability-empty` | `2ebef8e`: `GetCompendiumItem` zwraca `false` z ostrzeżeniem przy braku paku lub błędzie `getDocuments()`. Importery przechodzą wtedy do świata i kopii w Splacie, zgodnie z komentarzami w kodzie. 5/5 PASS, `npm test` 211/211 |
| (nowe) | **ZNALEZIONE przy ADV-001** | `ImportFeatures` porównywał wynik z `undefined`, a `GetCompendiumItem` zwraca `false` (pozostałe importery sprawdzają `false`). Nietrafiony UUID cechy szedł do `PopulateFeature(false)` i padał | poprawione w `2ebef8e` |
| T1 | zgoda | — | bez zmian |
| T2 / Q-07 | **PRZYJĘTE** (zawężenie) | `macro_icons.hbs:6,20` i `combat-helpers.js:93` wymagają `splat === "werewolf"`, czego Fera modern też nie spełniają. Różnica Savage Fera względem modern to `select-helpers.js:929` (listy) i `GetShifterRank` (rangi) | FND-003, Q-07, PR-008 zawężone. Runtime oznaczony jako INFERRED |
| T3 | **PRZYJĘTE** | pomijanie istniejących cech (`drop-helpers.js:1286`), wyjątek przy braku paku (ADV-001) | FND-004: dopisane trzy kwalifikacje |
| T4 / ADV-002 | **PRZYJĘTE CZĘŚCIOWO** | Słabość checkera przyjęta: v1 porównywał tylko segmenty [2] i [4]. **Odrzucam „log nie odczytany”**: `dump-packs.mjs` otwiera kopię bazy przez `classic-level`, a ten przy otwarciu odtwarza `000967.log`. Zrzut to więc pełny stan bazy, a nie samo SST | checker v2: pełny format UUID i liczba unikalnych. Wynik: 4840 wystąpień, 492 unikalne, 0 błędnych, 0 brakujących |
| T5 | **PRZYJĘTE** | flagi `has*` wynikają z Itemów, ale makra porównują `settings.splat`; moce i formy nie filtrują `isvisible` | SOT-007 i d01 doprecyzowane |
| T6 | **PRZYJĘTE** (moje FND-014 było błędne) | `wod-actor-base.js:301` tylko odczytuje `max`; zapis obejmuje `permanent`/`temporary`/`roll`. Blood Pool liczy się tylko przy generacji (`:399`), Paradox tylko przy Quintessence (`:428`) | d02 (tabela i FND-014), RSK-017, DEC-014, d05 |
| T7 | **PRZYJĘTE** | `_calculteMaxBloodSpend` to osobna funkcja; legacy korzysta z obu (`:1075-1076`) | FND-014 (#973): dwie funkcje, oba modele, DEC-010 otwarte |
| T8 / R1-D | **PRZYJĘTE** | GAP-014 utracił kwalifikator INFERRED | GAP-014 poprawione |
| T9 | **PRZYJĘTE** | „gałąź pada, więc bezpieczna” to błąd logiczny; ADV-001 to potwierdza | D07: ryzyko PR-001 „średnie”. Odwracalność: kod tak, dane nie. Nowe RSK-018 |
| T10 | zgoda | wynika z T5, T6 i T9 | D07 v1.1 |
| R1-A / R2-A | **PRZYJĘTE** | `phases.D07`, TEST-005, brak RSK/GAP/REG w JSON | `discovery.json` zsynchronizowany. Zasada: rekord w JSON jest aktualny; zmiana statusu dopisuje `revised` |
| R1-B | **PRZYJĘTE** | DEC-007 otwarte | relacja #973 → #1447 obniżona do INFERRED; #1447 nie jest już zawężany do `max` |
| R1-C / R2-C | **PRZYJĘTE** | baza ma 12 plików `*.test.mjs` | d00 i TEST-005 poprawione. Klucz 46 profili zapisany i odtwarzalny: `checks/group-splat-profiles.py` (115 → 46) |
| R2-B | **PRZYJĘTE** | — | komentarz w teście mówi już tylko o atrapie, bez twierdzenia o Foundry |

## Czego to nie zmienia
- Brak transakcji pozostaje (RSK-018). Jeśli serwer odrzuci `createEmbeddedDocuments` lub `actor.update` po usunięciu, aktor zostanie w stanie częściowym. Pełny rollback to osobna decyzja, poza PR-001. Ochrona dla użytkownika: kopia aktora przed wymianą.
- Foundry V14: NOT TESTED. Procedura: [foundry-acceptance-pr-001.md](foundry-acceptance-pr-001.md).

**Następny krok:** Mandor wykonuje scenariusze A–C z procedury na kopii świata.
