# Blood Pool: kontrolowany wyścig zapisów

Foundry 14.371, WoD20 7.7.0. Sonda d4715f410150613435e112a03a5554a32c56f15b, baza 10e5a31a756e9ad267c5e1cc2d7db12fe568e302. Osobne jednorazowe kopie świata i odrębne sesje GM oraz Player Owner. Wszystkie wydatki przez kliknięcie ósmego kwadratu w Stats. Bramka opóźnia operację, nigdy nie modyfikuje wysyłanych wartości.

W drugim wariancie odtworzono zasadę opisaną w zadaniu: po _onUpdate inicjator czyta świeży Item i wylicza minimum. Bramka czeka dokładnie między tym odczytem a item.update. Jest to rekonstrukcja, bez oryginalnego patcha Morosa.

## prototype / owner-removes-then-spends

Aktualizacje zastosowane w kolejności widzianej przez klienta MG (pola danych gry, pominięto metadane systemowe):

- Race Owner / Actor / {"flags.worldofdarkness.qaBloodCapacity": false}
- Race Owner / Item / {"system.max": 10, "system.temporary": 10}
- Race Owner / Item / {"system.temporary": 8}
- Gamemaster / Item / {"system.temporary": 10}
- initial / Gamemaster: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- initial / Race Owner: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- atEight / Gamemaster: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- atEight / Race Owner: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- afterF5 / Gamemaster: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- afterF5 / Race Owner: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- Kryterium 8/10 po F5: FAIL

## prototype / GM-removes-during-owner-spend

Aktualizacje zastosowane w kolejności widzianej przez klienta MG (pola danych gry, pominięto metadane systemowe):

- Gamemaster / Actor / {"flags.worldofdarkness.qaBloodCapacity": false}
- Race Owner / Item / {"system.max": 10, "system.temporary": 10}
- Race Owner / Item / {"system.temporary": 8}
- Gamemaster / Item / {"system.temporary": 10}
- initial / Gamemaster: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- initial / Race Owner: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- atEight / Gamemaster: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- atEight / Race Owner: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- afterF5 / Gamemaster: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- afterF5 / Race Owner: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- Kryterium 8/10 po F5: FAIL

## after-update / owner-removes-then-spends

Aktualizacje zastosowane w kolejności widzianej przez klienta MG (pola danych gry, pominięto metadane systemowe):

- Race Owner / Actor / {"flags.worldofdarkness.qaBloodCapacity": false}
- Race Owner / Item / {"system.max": 10}
- Gamemaster / Item / {}
- Race Owner / Item / {"system.temporary": 8}
- Race Owner / Item / {"system.temporary": 10}
- initial / Gamemaster: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- initial / Race Owner: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- atEight / Gamemaster: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- atEight / Race Owner: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- afterF5 / Gamemaster: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- afterF5 / Race Owner: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- Kryterium 8/10 po F5: FAIL

## after-update / GM-removes-during-owner-spend

Aktualizacje zastosowane w kolejności widzianej przez klienta MG (pola danych gry, pominięto metadane systemowe):

- Gamemaster / Actor / {"flags.worldofdarkness.qaBloodCapacity": false}
- Race Owner / Item / {"system.max": 10}
- Gamemaster / Item / {}
- Race Owner / Item / {"system.temporary": 8}
- Gamemaster / Item / {"system.temporary": 10}
- initial / Gamemaster: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- initial / Race Owner: karta [12, 12], mapa [12, 12], źródło Itemu [12, 12], na turę 1
- atEight / Gamemaster: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- atEight / Race Owner: karta [8, 10], mapa [8, 10], źródło Itemu [8, 10], na turę 1
- afterF5 / Gamemaster: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- afterF5 / Race Owner: karta [10, 10], mapa [10, 10], źródło Itemu [10, 10], na turę 1
- Kryterium 8/10 po F5: FAIL

## Wniosek

Zwykły zapis liczby 10 wyliczonej z 12 może nadpisać późniejsze 8. Sam wybór hooka ani wybór jednego klienta do przycięcia nie zapewnia kolejności względem wydatku. Wznowienie starego żądania w sondzie nastąpiło dopiero po odczycie 8/10 przez oba klienty.

Model Node (queue-model.cjs, 2/2): dopiero wspólny wykonawca wszystkich operacji na jednym Blood Pool, czytający aktualny stan po wejściu do kolejki i czekający na zapis przed rozpoczęciem następnej operacji, utrzymał 8/10 dla obu kolejności. Alternatywa: serwerowy warunkowy zapis z ponowieniem po konflikcie albo atomowe minimum na aktualnej wartości. Obecne kliknięcie i przeliczenie mają niezależne ścieżki zapisu. Kolejka w pamięci każdego klienta z osobna nie zapewnia tej gwarancji; obejście wspólnego wykonawcy przez bezpośredni zapis również ją narusza. Kolejki nie wdrażano ani nie mierzono w Foundry.
