# D06 — testy, macierz regresji i dowody
## Wykonane
| ID | Zakres | Wynik | Ograniczenie |
| --- | --- | --- | --- |
| TEST-001 | 11 istniejących plików logiki | PASS — 191 testów, 0 fail/cancelled/skipped | Node v22.21.1, atrapy Foundry |
| TEST-002 | wybrane kontrole release.test.mjs | PASS — 7 testów, 0 fail/cancelled/skipped | niepełny zestaw kontroli wydania |
| TEST-003 | 125 lokalnych plików względem hashy blobów Git | PASS — 0 rozbieżności | pierwotny snapshot, nie całe archiwum |
| PROBE-001 | zastąpienie istniejącego Splat po zgodzie | FAIL funkcjonalny: ReferenceError, 0 delete | błąd odtworzony w Node; bez UI |
| TEST-004 | ekstrakcja defineSchema sześciu modeli | PASS wykonania ekstraktora | deskryptory pól, nie walidacja Foundry |
| TEST-005 | pełne npm test (12 plików bazy v7.4.0) | PASS — 206/206 (iteracja 2) | Node v22.23.5, pełne repozytorium; nadal atrapy Foundry |
| PROBE-002 | wymiana Splata po usunięciu ReferenceError | FAIL funkcjonalny: TypeError na `this.actor`, 0 delete | łatana kopia tymczasowa; [reproduktor](checks/reproduce-splat-replacement-masked.mjs) |
| CHK-SPLAT-REF | odwołania UUID Splat → składniki w pakach | PASS (v2) — 4840/4840 wystąpień, 492 unikalne UUID, 0 błędnego formatu, 0 brakujących | analiza danych; v2 sprawdza pełny format `Compendium.worldofdarkness.<pak>.Item.<id>` (v1 porównywała tylko pak i id, ADV-002); nie dowodzi rozwiązania UUID przez Foundry; [skrypt](checks/check-splat-references.py) |
| CHK-SPLAT-PROFILES | 46 profili D01 z katalogu 115 Splatów | PASS — 115 → 46 | klucz: game, settings.id, variantsheet, era, sygnatura capability (variant poza kluczem); [skrypt](checks/group-splat-profiles.py) |
| TEST-009 | `tests/drop-splat.test.mjs` na gałęzi `fix/splat-replacement` | v7.4.0: 2 PASS / 3 FAIL; `16c817a`: 3 PASS / 2 FAIL (ADV-001 A brak paku, B odrzucony odczyt); `2ebef8e`: 5/5 PASS; pełne `npm test` 211/211 | Node, atrapy dokumentów; nie wykonuje DataModel, hooków ani zapisu serwera |
| TEST-010 | odbiór PR-001 w Foundry V14 na kopii aktora | NOT TESTED | procedura: [reviews/foundry-acceptance-pr-001.md](reviews/foundry-acceptance-pr-001.md) |
| TEST-006 | Foundry V14 / oba typy kart | BLOCKED | brak dostępnej instancji w tej sesji; środowisko wykonawcze ponownie niedostępne |
| TEST-007 | dwa klienty i aktorzy tokenowi | BLOCKED | brak bieżącej próby runtime |
| TEST-008 | prywatny prototyp ZIP | NOT TESTED | nie użyto jako źródła aktualnego działania |

TEST-001 obejmuje attribute-augmentation-helpers, attribute-augmentation-popup, bio-visibility, bonus-helpers, combat-helpers, dialog-generalroll, dice-roll, health, migration-version, spirit-weapon-pools i totals. TEST-002 obejmuje: wymagane pola system.json, typy template.json, zgodność wersji package/manifest, URL wydania, parsowanie modułów, cele względnych importów i znane cykle. Nie sumować „błąd odtworzony” jako dodatkowego poprawnego scenariusza użytkownika.

## Polecenia odtworzenia
W katalogu kodu odpowiadającym SHA `32e360a6953d41685bc605ba2cc68e9998b2f9b8`:
```sh
node --test tests/attribute-augmentation-helpers.test.mjs tests/attribute-augmentation-popup.test.mjs tests/bio-visibility.test.mjs tests/bonus-helpers.test.mjs tests/combat-helpers.test.mjs tests/dialog-generalroll.test.mjs tests/dice-roll.test.mjs tests/health.test.mjs tests/migration-version.test.mjs tests/spirit-weapon-pools.test.mjs tests/totals.test.mjs

node --test --test-name-pattern='every module script parses|relative imports point|module scripts do not import|system.json has|template.json parses|same version|version' tests/release.test.mjs

node docs/architecture/7.4.0/checks/extract-catalog.mjs
node docs/architecture/7.4.0/checks/reproduce-splat-replacement.mjs
```

Ostatni reproduktor kończy się sukcesem technicznym, jeżeli odtworzy oczekiwany błąd. To nadal FAIL funkcjonalności zastępowania, nie PASS działania systemu. Po poprawce reproduktor należy zastąpić testem oczekiwanego poprawnego rezultatu.

## Regression Test Matrix — wymagane kombinacje runtime
Wszystkie poniższe pozycje mają status NOT TESTED; dostęp do środowiska jest ich obecną blokadą.
| ID | Scenariusze | Warianty i oczekiwany wynik |
| --- | --- | --- |
| REG-001 | SCN-003/004/005/016/017 | baza→Bonus→total→pula/soak/inicjatywa/ruch; aktywacja i cofnięcie bez przeładowania |
| REG-002 | SCN-006 | PC z bloodpool i bez niego; właściciel/GM/Observer; earthbound; trzy stałe Itemy; reset zachowuje ID |
| REG-003 | SCN-018 | dwa okna tego samego GM, GM+właściciel; kolizja pierwszego tworzenia; dwa +1; jawny zapis oczekiwanego ograniczenia |
| REG-004 | SCN-007/016 | Werewolf, Fera i custom forms; formy bazowe, skrajne wartości i pancerz |
| REG-005 | SCN-014/015 | mortal zwykłe zdrowie, Changeling dwa tory, Wraith Corpus, duch; brak przecieku wartości między torami |
| REG-006 | SCN-008/009/010 | Willpower/permanent/temporary, brak zasobu, Arete/Lore/standard; rzut bez aktora |
| REG-007 | SCN-011/012/013 | melee/natural/ranged, spirit Rage/Willpower, extraSuccesses, wound penalty; brak duplikatu Combatant |
| REG-008 | SCN-002/021 | czysty PC; obecny Splat; custom definicja; anulowanie; własne Itemy i notatki; awaria po częściowym zapisie |
| REG-009 | SCN-019 | GM/owner/Observer/Limited; Bio, pola custom, puste HTML, portret i metadane rodzaju postaci |
| REG-010 | SCN-020 | kopie światów PC/legacy; stare Bonusy; brakujące pola; embedded/world Item; compendia świata |
| REG-011 | SCN-017 | AppV1/AppV2, języki, motywy, zamknięty popup, widoczna zakładka Combat, długie specjalizacje |
| REG-012 | CAP-004/CAP-011 | hybryda Mage+Ghoul, custom Ability i custom Splat; dodatnia capability i jej brak |
| REG-013 | CAP-008 | wszystkie 6 kluczy epok oraz krótkie/pełne wartości; poprawny fallback i brak zmiany zapisanej semantyki |
| REG-014 | wszystkie wspólne ścieżki | PC dla każdej wykrytej rodziny i reprezentatywne legacy; zakres rozszerzać według warunków, nie tylko etykiet |
| REG-015 | SCN-002/007/012/016 | Garou Savage Age (`settings.splat = bilai`) i Fera Savage Age obok Werewolf modern: makra Frenzy/Shapechange, skok Glabro/Crinos, nazwy rang, listy Breed/Auspice/Tribe, kolor kości; wygląd karty jako kontrola pozytywna (FND-003) |

## Strategia warstw
Unit sprawdza obliczenia i kategorie. Integracja powinna łączyć realne funkcje reguł z reprezentatywnymi modelami; atrapy nie mogą udawać gwarancji serwera. Runtime potwierdza modele, uprawnienia, hooki i kolejność. UI potwierdza widoczny wynik po renderze. Migracja korzysta wyłącznie z kopii świata. Multi-client mierzy oba żądania, wynik zapisu i odświeżenie. Cross-splat łączy warianty posiadające capability z przypadkiem, który jej nie ma.
Nie przypisywać N/A tylko na podstawie Game; musi wynikać z braku właściwej capability albo konkretnego kontraktu.

Definicje i ograniczenia testów: [tests/README.md](https://github.com/JohanFalt/Foundry_WoD20/blob/32e360a6953d41685bc605ba2cc68e9998b2f9b8/tests/README.md).
