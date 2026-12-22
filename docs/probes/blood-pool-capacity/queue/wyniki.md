# Blood Pool: wspólny wykonawca dla dwóch klientów

Prototyp QA na WoD20 7.7.0 (10e5a31a756e9ad267c5e1cc2d7db12fe568e302). Uruchamiacz i pomiar wywodzą się z 4b62bc6c534a592689e9992ddc6eb46d3cb10d86. Oddzielna kopia świata, Foundry 14.371, jedna sesja Gamemaster i jedna sesja Player Owner. Test dotyczy osadzonego Itemu na światowym Vampire PC 13. pokolenia. Wybór tego Itemu do sondy jest zapisany na aktorze. Aktywność symulowanego +2 zapisuje się na Itemie w tej samej aktualizacji co efektywne maksimum i bieżąca krew.

## Foundry

Każdą próbę wyścigu rozpoczęto od zweryfikowanego 12/12. Rejestrator zatrzymywał pierwszą wysyłkę do serwera i zwalniał ją dopiero po przyjęciu drugiego żądania przez kolejkę. Przy zablokowanym pierwszym zapisie dwaj klienci wykonywali prepareData(). Dziennik zawiera faktyczne próby uaktualnienia, pola wysłane do serwera po odjęciu niezmienionych wartości, odpowiedzi, powiadomienia obu klientów i odczyty po odświeżeniu. Numeracja niżej wskazuje zdarzenia w journal.json.

### set-Owner

- Race Owner zleca set=8; MG przyjął #17, odczytał 12/12 (#18), wysłał {"system.temporary": 8} (#22), potwierdzenie #23.
- Race Owner zleca bonus=False; MG przyjął #21, odczytał 8/12 (#27), wysłał {"system.max": 10, "flags.worldofdarkness.qaBloodCapacity": false} (#29), potwierdzenie #31.
- Po F5 Gamemaster: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.
- Po F5 Race Owner: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.

### bonus-Owner

- Race Owner zleca bonus=False; MG przyjął #52, odczytał 12/12 (#53), wysłał {"system.temporary": 10, "system.max": 10, "flags.worldofdarkness.qaBloodCapacity": false} (#57), potwierdzenie #58.
- Race Owner zleca set=8; MG przyjął #56, odczytał 10/10 (#62), wysłał {"system.temporary": 8} (#64), potwierdzenie #65.
- Po F5 Gamemaster: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.
- Po F5 Race Owner: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.

### set-GM

- Race Owner zleca set=8; MG przyjął #87, odczytał 12/12 (#88), wysłał {"system.temporary": 8} (#92), potwierdzenie #93.
- Gamemaster zleca bonus=False; MG przyjął #91, odczytał 8/12 (#97), wysłał {"system.max": 10, "flags.worldofdarkness.qaBloodCapacity": false} (#99), potwierdzenie #100.
- Po F5 Gamemaster: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.
- Po F5 Race Owner: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.

### bonus-GM

- Gamemaster zleca bonus=False; MG przyjął #122, odczytał 12/12 (#123), wysłał {"system.temporary": 10, "system.max": 10, "flags.worldofdarkness.qaBloodCapacity": false} (#127), potwierdzenie #128.
- Race Owner zleca set=8; MG przyjął #126, odczytał 10/10 (#132), wysłał {"system.temporary": 8} (#134), potwierdzenie #136.
- Po F5 Gamemaster: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.
- Po F5 Race Owner: karta [8, 10], mapa [8, 10], Item [8, 10], na turę 1.

### control-GM

- Gamemaster zleca bonus=False; MG przyjął #157, odczytał 11/12 (#158), wysłał {"system.temporary": 10, "system.max": 10, "flags.worldofdarkness.qaBloodCapacity": false} (#160), potwierdzenie #161.
- Po F5 Gamemaster: karta [10, 10], mapa [10, 10], Item [10, 10], na turę 1.
- Po F5 Race Owner: karta [10, 10], mapa [10, 10], Item [10, 10], na turę 1.

**Brak aktywnego MG:** gracz kliknął tor i spróbował włączyć premię. Dwa ostrzeżenia, treść: Blood Pool requires an active GM.. Na karcie, w mapie i w Itemie pozostało 10/10. Brak prób zapisu.

## Node

Pełny npm test: 667/667. Dodatkowy test node-probe.mjs uruchamia funkcję kolejki z patcha oraz symuluje potwierdzenia zapisu. Sprawdził oba porządki, odmowę dla nie-właściciela i zachowanie bez MG. Wynik: 1/1.

## Granice gwarancji

- Kolejka działa na wyznaczonym aktywnym MG i jest kluczowana UUID Itemu. Zlecenia od gracza docierają przez Foundry User.query; wykonawca sprawdza właściciela również przy rozpoczęciu operacji. Po odczycie źródła Itemu obniżenie pojemności zapisuje min(aktualna krew, nowe maksimum). Kliknięcie kwadratu ustawia wskazaną wartość bez przekraczania maksimum. Przygotowanie aktora pomija zapis generacyjny wyłącznie dla jawnie wskazanego Itemu; mapa powstaje ze snapshota osadzonego Itemu.
- Formularz edycji samej Zalety (m.in. system.max), makro lub moduł wywołujący bezpośrednio item.update, updateEmbeddedDocuments albo import/zastąpienie dokumentu mogą ominąć kolejkę. Samo ustawienie flagi przez makro też omija operację bonus. Podpięto tylko tor karty i symulowaną zmianę premii. Zmiana pokolenia zarządzanego PC sama nie kolejkuje synchronizacji; następne obsługiwane zlecenie odczyta nowe pokolenie.
- Bez aktywnego MG brak zapisu i brak odłożenia do późniejszego wykonania. Sonda wymaga prawa Foundry do zapytań między użytkownikami. Nie ma gwarancji odzyskania kolejki przy rozłączeniu wykonawcy w trakcie zapisu, ponowieniu ani zewnętrznych zapisach bezpośrednich. Test dotyczy stałej sesji MG i światowego aktora PC.

Pliki: blood-queue.patch (względem czystej bazy), journal.json, foundry-final.log, node.log i npm-final.log.
