import json
from pathlib import Path
here = Path(__file__).parent
out = ['# Blood Pool: kontrolowany wyścig zapisów',
       '', 'Foundry 14.371, WoD20 7.7.0. Sonda d4715f410150613435e112a03a5554a32c56f15b, baza 10e5a31a756e9ad267c5e1cc2d7db12fe568e302. Osobne jednorazowe kopie świata i odrębne sesje GM oraz Player Owner. Wszystkie wydatki przez kliknięcie ósmego kwadratu w Stats. Bramka opóźnia operację, nigdy nie modyfikuje wysyłanych wartości.',
       '', 'W drugim wariancie odtworzono zasadę opisaną w zadaniu: po _onUpdate inicjator czyta świeży Item i wylicza minimum. Bramka czeka dokładnie między tym odczytem a item.update. Jest to rekonstrukcja, bez oryginalnego patcha Morosa.']
for mode in ['prototype','after-update']:
    d = json.loads((here / (mode+'.json')).read_text())
    assert len(d['cases']) == 2
    for case in d['cases']:
        phase = case['phase']
        out.extend(['', '## '+mode+' / '+phase, '',
                    'Aktualizacje zastosowane w kolejności widzianej przez klienta MG (pola danych gry, pominięto metadane systemowe):',''])
        for e in d['events']:
            if e['phase'] == phase and e['client']=='Gamemaster' and e['kind']=='applied':
                fields = {k:v for k,v in e['fields'].items() if not k.startswith('_')}
                out.append('- '+e['author']+' / '+e['doc']+' / '+json.dumps(fields))
        for moment in ['initial','atEight','afterF5']:
            for row in case[moment]:
                out.append('- '+moment+' / '+row['client']+': karta '+str(row['card'])+', mapa '+str(row['map'])+', źródło Itemu '+str(row['item'])+', na turę '+str(row['perturn']))
        out.append('- Kryterium 8/10 po F5: '+('PASS' if case['pass'] else 'FAIL'))
out.extend(['','## Wniosek', '',
            'Zwykły zapis liczby 10 wyliczonej z 12 może nadpisać późniejsze 8. Sam wybór hooka ani wybór jednego klienta do przycięcia nie zapewnia kolejności względem wydatku. Wznowienie starego żądania w sondzie nastąpiło dopiero po odczycie 8/10 przez oba klienty.',
            '', 'Model Node (queue-model.cjs, 2/2): dopiero wspólny wykonawca wszystkich operacji na jednym Blood Pool, czytający aktualny stan po wejściu do kolejki i czekający na zapis przed rozpoczęciem następnej operacji, utrzymał 8/10 dla obu kolejności. Alternatywa: serwerowy warunkowy zapis z ponowieniem po konflikcie albo atomowe minimum na aktualnej wartości. Obecne kliknięcie i przeliczenie mają niezależne ścieżki zapisu. Kolejka w pamięci każdego klienta z osobna nie zapewnia tej gwarancji; obejście wspólnego wykonawcy przez bezpośredni zapis również ją narusza. Kolejki nie wdrażano ani nie mierzono w Foundry.'])
(here/'wyniki.md').write_text('\n'.join(out)+'\n')
