import json
from pathlib import Path
here=Path(__file__).parent
records=json.loads((here/'journal.json').read_text())
assert len(records['cases'])==6 and all(c['pass'] for c in records['cases'])
report=['# Blood Pool: wspólny wykonawca dla dwóch klientów', '',
'Prototyp QA na WoD20 7.7.0 (10e5a31a756e9ad267c5e1cc2d7db12fe568e302). Uruchamiacz i pomiar wywodzą się z 4b62bc6c534a592689e9992ddc6eb46d3cb10d86. Oddzielna kopia świata, Foundry 14.371, jedna sesja Gamemaster i jedna sesja Player Owner. Test dotyczy osadzonego Itemu na światowym Vampire PC 13. pokolenia. Wybór tego Itemu do sondy jest zapisany na aktorze. Aktywność symulowanego +2 zapisuje się na Itemie w tej samej aktualizacji co efektywne maksimum i bieżąca krew.',
'', '## Foundry', '',
'Każdą próbę wyścigu rozpoczęto od zweryfikowanego 12/12. Rejestrator zatrzymywał pierwszą wysyłkę do serwera i zwalniał ją dopiero po przyjęciu drugiego żądania przez kolejkę. Przy zablokowanym pierwszym zapisie dwaj klienci wykonywali prepareData(). Dziennik zawiera faktyczne próby uaktualnienia, pola wysłane do serwera po odjęciu niezmienionych wartości, odpowiedzi, powiadomienia obu klientów i odczyty po odświeżeniu. Numeracja niżej wskazuje zdarzenia w journal.json.']
for c in records['cases']:
    phase=c['phase']
    if phase=='no-GM':
        report+=['','**Brak aktywnego MG:** gracz kliknął tor i spróbował włączyć premię. Dwa ostrzeżenia, treść: '+c['warnings'][0]+'. Na karcie, w mapie i w Itemie pozostało 10/10. Brak prób zapisu.']
        continue
    e=[x for x in records['events'] if x['phase']==phase]
    report+=['','### '+phase,'']
    for op in c['done']:
        order=op['id']
        trace={x['kind']:x['seq'] for x in e if x.get('id')==order and x['client']=='Gamemaster'}
        read=next(x for x in c['reads'] if x['id']==order)
        fields=next(x['fields'][0] for x in e if x['kind']=='send' and x['id']==order)
        fields={k:v for k,v in fields.items() if k!='_id'}
        report.append(f"- {op['from']} zleca {op['operation']}={op['value']}; MG przyjął #{trace['queued']}, odczytał {read['temporary']}/{read['max']} (#{trace['read']}), wysłał {json.dumps(fields)} (#{trace['send']}), potwierdzenie #{trace['ack']}.")
    for row in c['after']:
        report.append(f"- Po F5 {row['client']}: karta {row['card']}, mapa {row['map']}, Item {row['item']}, na turę {row['perturn']}.")
    assert len([x for x in e if x['kind']=='boot-init'])==2
report+=['','## Node','',
'Pełny npm test: 667/667. Dodatkowy test node-probe.mjs uruchamia funkcję kolejki z patcha oraz symuluje potwierdzenia zapisu. Sprawdził oba porządki, odmowę dla nie-właściciela i zachowanie bez MG. Wynik: 1/1.',
'', '## Granice gwarancji', '',
'- Kolejka działa na wyznaczonym aktywnym MG i jest kluczowana UUID Itemu. Zlecenia od gracza docierają przez Foundry User.query; wykonawca sprawdza właściciela również przy rozpoczęciu operacji. Po odczycie źródła Itemu obniżenie pojemności zapisuje min(aktualna krew, nowe maksimum). Kliknięcie kwadratu ustawia wskazaną wartość bez przekraczania maksimum. Przygotowanie aktora pomija zapis generacyjny wyłącznie dla jawnie wskazanego Itemu; mapa powstaje ze snapshota osadzonego Itemu.',
'- Formularz edycji samej Zalety (m.in. system.max), makro lub moduł wywołujący bezpośrednio item.update, updateEmbeddedDocuments albo import/zastąpienie dokumentu mogą ominąć kolejkę. Samo ustawienie flagi przez makro też omija operację bonus. Podpięto tylko tor karty i symulowaną zmianę premii. Zmiana pokolenia zarządzanego PC sama nie kolejkuje synchronizacji; następne obsługiwane zlecenie odczyta nowe pokolenie.',
'- Bez aktywnego MG brak zapisu i brak odłożenia do późniejszego wykonania. Sonda wymaga prawa Foundry do zapytań między użytkownikami. Nie ma gwarancji odzyskania kolejki przy rozłączeniu wykonawcy w trakcie zapisu, ponowieniu ani zewnętrznych zapisach bezpośrednich. Test dotyczy stałej sesji MG i światowego aktora PC.',
'', 'Pliki: blood-queue.patch (względem czystej bazy), journal.json, foundry-final.log, node.log i npm-final.log.']
(here/'wyniki.md').write_text('\n'.join(report)+'\n')
