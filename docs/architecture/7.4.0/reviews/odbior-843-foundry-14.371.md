# WoD20 #843 — odbiór edycji premii do obrażeń w Foundry

**PASS dla zachowania objętego #843 na sprawdzonej karcie PC.** Cztery sukcesy ataku dały premię 3. Zmiana na 1 dała pięć kości obrażeń. W osobnym rzucie pozostawienie pełnej premii 3 dało siedem kości. Ostrzał Spray zachował własny sposób dzielenia puli.

1 grudnia 2026. Charon wykonał rzuty w sesji GM, w Brave, na karcie „1173 — próba obrażeń” w laboratorium `wod20-1173-acceptance`, Foundry 14.371. Kandydat na forku to `2e2ae2ea62e8026eedc9bec795a471ba45a3b384`. Mandor potwierdził zgodność szablonu dialogu podanego przez serwer z tym commitem. Pełnego SHA instalacji ani zgodności wszystkich jej plików nie zweryfikowano.

Rzuty wykonano z karty przez przycisk Roll. Liczbę kości odczytano z wyników poszczególnych kości na kartach czatu. Zwiększano modyfikator **ataku** w oknie rzutu, aby uzyskać nadwyżkę sukcesów. Modyfikator obrażeń pazurów wynosił +4 przy Sile 2, pistoletu +6. Postać była Wounded (−2), co dawało bazę 4 w obu przypadkach.

| Próba | Obserwacja w Foundry | ID karty obrażeń lub ataku |
|---|---|---|
| Pazury, 4 sukcesy | Premia 3 → 1. Kości 3, 1, 9, 10, 3. | `NHQ0WzDSEVZfCiO1` |
| Następny atak tą samą bronią | Po wcześniejszej edycji 2 → 1 (5 kości) kolejny atak osiągnął 4 sukcesy. Nowe pole miało 3. Bez edycji wypadło 7 kości. | `2yu4teBQCJrHePuE`, `Pu1v6YicAvNhdNB6` |
| Dolna granica | Z premii 9 wpisano 0. Kości 4, 10, 6, 8. | `1JWlOnW9CBwumQBd` |
| Walidacja | Przy maksimum 2 wpisy `½`, `−1`, `3`, `1.5` i puste pole blokowały Roll. Wpis pozostawał w polu, ostatnie ID czatu pozostawało ID ataku. Poprawienie na 1 pozwoliło rzucić. | `prwJ7L99bWqdWI8K` → `2yu4teBQCJrHePuE` |
| Zmiana trudności z błędnym wpisem | Kliknięto trudność 7 przy wpisie `½`. Wpis przetrwał, Roll był zablokowany. Po poprawieniu na 1 karta czatu pokazała pierwotną trudność 6 i 5 kości. | `jQ50jPeVXuS67yRt` |
| Pistolet, pojedynczy strzał | 9 sukcesów, premia 8 → 1, 5 kości. | `nieGB13trqxLSMfZ` |
| Burst | 4 sukcesy, premia 3 → 0, 4 kości. | `t9o3TMcXekS5tHy4` |
| Full-auto | 3 sukcesy, premia 2 → 1, 5 kości. | `NduYK03orG2cPxvq` |
| Spray, jeden cel | 10 sukcesów, premia 9 tylko do odczytu, 13 kości. | `r6ccPWiHwrcwPCvZ` |
| Spray, dwa cele | 8 sukcesów, premia 7 tylko do odczytu. Czat pokazał trafienie obu celów. Pierwsza pula 10, 5, 6, 2, 5, 7, 8. Druga 5, 10, 9, 9, 5, 4, 9. | `qqSLqlx33gVPEz07` |
| Brak nadwyżki i sam rzut obrażeń | Po ataku z jednym sukcesem premia 0 była tekstem. Bezpośredni rzut obrażeń również pokazał 0 bez pola i dał 4 kości. | Bezpośredni rzut `xHXsuqwkmemZP4Cc` |
| Wyłączone „Successes add to damage”, po F5 | 12 sukcesów, premia 0 jako tekst, 4 kości. Po przywróceniu opcji i F5 atak z 6 sukcesami dał edytowalne 5, następnie 9 kości. | `63gyhjhfkJXoeIqf`, `cD2sDzi5IB2GfxG7` |

**Obserwacja dotycząca ustawień świata.** Bezpośrednio po zapisaniu wyłączonej opcji, jeszcze przed F5, atak z 2 sukcesami dał edytowalną premię 1 i 5 kości (`MKmke6ax8kx7uGhc`, `Wdx78HpYCGaFvlMN`). Ponownie otwarty formularz pokazywał opcję wyłączoną. Dopiero pomiar po F5 wykazał wyłączenie przenoszenia. Bez porównania identycznej sekwencji na bazowym 7.4.0 nie można przypisać tego zachowania zmianie #843.

Po próbie przywrócono „Roll attack” pazurów, trzy pierwotnie wyłączone tryby ognia pistoletu oraz włączoną opcję przenoszenia sukcesów. Wyniki pochodzą z jednej karty typu Mortal. Nie prowadzono porównawczej sesji Spray na czystym 7.4.0 ani prób na innych liniach postaci.
