# 04. Modele rozwiązania

Kryteria oceny: zgodność z V20 s. 315 i DA (01), zachowanie intencji autora mocy bez właściciela, kompatybilność zapisów, PC i legacy, zmiana Drogi, lokalizacja, koszt i ryzyko. Wszystkie oceny w tym pliku to INFERRED, chyba że zaznaczono inaczej.

## Wymiary decyzji (z zadania)

| Wymiar | Ustalenie |
|---|---|
| Wybór konkretnej Cnoty | Potrzebny tylko dla wyjątków (Eye of Unforgiving Heaven). To warunek użycia, nie składnik puli. |
| Wybór funkcjonalnego miejsca | Odpowiada regule V20 s. 315 i zapisowi łącznemu w DA. To już robi system (`conscience`, `selfcontrol`). |
| Rozwiązanie cechy przy rzucie po właścicielu | Już działa dla wampira PC i legacy (VERIFIED, 03 §4). |
| Kompatybilność zapisów | Zapisy to klucze miejsc. Każda zmiana kluczy wymaga migracji danych światów; zmiana etykiet nie. |
| Zmiana Drogi | Model miejsca obsługuje ją bez kodu (VERIFIED, 03 §4.3). |
| Lokalizacja i etykiety MG | Karta czatu już używa etykiety właściciela; problem dotyczy tylko selektora. |

## M0. Zostawić bez zmian

- Pula: poprawna dla wampira (VERIFIED).
- Selektor: dwie pozycje na wartość; wybór autora ginie po ponownym otwarciu (03 §3.4, wyświetlanie Foundry HYPOTHESIS).
- Demon: K-1..K-3 zostają.
- Koszt: 0. Ryzyko: autor sądzi, że zapisał „Instinct”, a widzi coś innego; zgłoszenia „wybór się nie zapisuje”.
- **Ocena:** dopuszczalne, jeśli Johan uzna duplikaty za świadome. Nie rozwiązuje pytania 831-B.

## M1. Miejsce + jedna pozycja na miejsce (REKOMENDOWANY)

Zmiana: w trzech blokach statycznych `power-roll.js` cztery pozycje zastąpić dwiema:

```
{ value: "conscience",  label: "Conscience / Conviction" }   // localize(conscience) + " / " + localize(conviction)
{ value: "selfcontrol", label: "Self-Control / Instinct" }
{ value: "courage",     label: "Courage" }
```

- Zapis i pula: bez zmian. Wartości istniejących mocy działają tak samo. Migracja: niepotrzebna.
- Autor widzi prawdę: wybiera miejsce, a cechę wyznaczy Droga właściciela. Zgodne z kartą postaci V20 s. 519 i zapisem DA.
- Zmiana Drogi i karta czatu: bez zmian (już poprawne).
- Lokalizacja: złożenie dwóch istniejących kluczy, bez nowych wpisów w `lang/*.json`. Alternatywa: nowe klucze `wod.advantages.virtue.conscienceconviction` itd. w 7 językach (koszt tłumaczeń, decyzja D-3).
- Lista ma o dwie pozycje mniej. To świadoma zmiana zawartości list z kontraktu 831-A (AC-2, AC-3 porównywały listy). Combination i Discipline Power nadal mają identyczne listy.
- Demon: K-1 nadal rzuca Conscience Demona, ale etykieta „Conscience / Conviction” jest mniej myląca niż samo „Conviction”. K-2, K-3 bez zmian. Poza zakresem.
- Ryzyko: testy lub dane użytkowników zależne od etykiet list. Na `3d598d9` żaden test nie sprawdza list `power-roll.js` z Cnotami (VERIFIED: `grep`). Test 831-A `tests/combination-roll-traits.test.mjs` na `686a18a` porównuje listy Combination i Discipline Power; po M1 nadal będą identyczne (INFERRED, do potwierdzenia przy implementacji). Jeśli 831-A ma zrzut wzorcowy list innych typów (T-A2), trzeba go świadomie zaktualizować.
- Koszt: około 12 linii w jednym pliku + testy.

### M1b. Wariant: etykieta właściciela, gdy Item ma aktora

Gdy Item należy do aktora, pozycje miejsca pokazują jego aktualne etykiety (wampir na Ścieżce: „Conviction”, „Instinct”; legacy Demon: „Conscience”, „Conviction” dla `selfcontrol`). Bez aktora: etykiety łączne jak w M1.

- Zaleta: na legacy Demonie selektor mówi prawdę o tym, co rzuci (K-2 staje się jawne).
- Wady: lista zależy od właściciela (trudniej porównywać listy w testach); PC Demon nie ma `selfcontrol`, więc trzeba zdecydować, czy pokazywać puste miejsce; po zmianie Drogi etykieta w selektorze się zmienia, co jest poprawne, ale zaskakuje.
- **Ocena:** sensowne, ale to więcej logiki opartej na właścicielu. Proponuję jako opcję D-2, nie domyślną.

## M2. Zapis konkretnej Cnoty + odwzorowanie przy rzucie

Nowe wartości `conviction`, `instinct`; przy rzucie odwzorowanie na miejsce właściciela (Conviction → `conscience` u wampira), opcjonalnie tryb ścisły.

- Kolizja: `conviction` już znaczy Cnotę Demona PC i pulę Łowcy (02 §1). Odwzorowanie musiałoby zależeć od splatu właściciela. VERIFIED (kolizja kluczy).
- Wymaga wspólnego resolvera dla PC i legacy, rozróżnienia splatów i reguły dla starych zapisów `conscience`. To właśnie zakres 831-D.
- Daje formalnie „intencję autora”, ale V20 s. 315 i tak każe ją zignorować w puli. Zysk mechaniczny: zero poza wyjątkami.
- **Ocena:** nieopłacalne w 831-B. Odrzucam.

## M3. Miejsce + flaga „wymaga konkretnej Cnoty”

Pole na mocy (np. `system.requiresvirtue = "conscience"`), które blokuje albo ostrzega przy rzucie, gdy właściciel ma odpowiednik.

- Modeluje Eye of Unforgiving Heaven i podobne.
- To „warunek użycia”, kategoria wyłączona z #831 w 831-A §4. Wymaga pola w modelu danych Itemu, UI i decyzji, czy blokować, czy ostrzegać.
- **Ocena:** poza 831-B. Kandydat na osobne zgłoszenie, jeśli Mandor albo Johan uznają to za potrzebne (D-5).

## M4. Klucze per linia (`vampire.conscience`, `demon.conviction`, `hunter.conviction`)

- Rozwiązuje K-1..K-4 u źródła.
- Wymaga migracji wszystkich zapisów mocy, zmiany paczek, Splatów, mapy aktora i dialogów. Zakres v8.x.
- **Ocena:** poza 831-B. Zapisać jako kierunek dla 831-D lub v8.x.

## Porównanie

| Kryterium | M0 | M1 | M1b | M2 | M3 | M4 |
|---|---|---|---|---|---|---|
| Zgodność z V20 s. 315 w puli | tak | tak | tak | tak (z odwzorowaniem) | tak | tak |
| Wybór autora czytelny po ponownym otwarciu | nie | tak (miejsce) | tak | tak | tak | tak |
| Wyjątek „tylko Conscience” | nie | nie | nie | opcjonalnie | tak | nie |
| Zmiana kluczy / migracja | nie | nie | nie | tak / częściowo | nowe pole | tak / tak |
| Nowy resolver | nie | nie | nie | tak | nie | tak |
| Demon K-1..K-3 | zostają | zostają (łagodniejsza etykieta) | K-2 jawne | wymaga splatu | zostają | rozwiązane |
| Koszt | 0 | mały | średni | duży | średni | bardzo duży |

## Rekomendacja

1. **831-B = M1.** Zostawić obecne rozstrzyganie po właścicielu (jest zgodne z regułą), usunąć duplikaty etykiet. Bez resolvera i migracji.
2. Wyjątki (M3), Demon (K-1..K-3) i Conviction Łowcy (`roll` = 0) jako osobne zgłoszenia po decyzji Mandora.
3. Brak cechy u właściciela: zostawić 0 kości (zachowanie bazy) i rozważyć tylko poprawę tytułu karty („X (0)” zamiast zniknięcia składnika). To decyzja D-4, nie warunek M1.
