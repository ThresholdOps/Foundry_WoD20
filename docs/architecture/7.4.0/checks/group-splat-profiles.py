#!/usr/bin/env python3
"""CHK-SPLAT-PROFILES: reproduces the D01 "Splat x capability" table from data/splat-pack-catalog.json.
Grouping key: (settings.game, settings.id, settings.variantsheet, settings.era, capability signature).
settings.variant is NOT part of the key; variants are listed per group.
Capability signature = flags the PC model would derive from the Splat's own Items
(willpower, gnosis, group virtue/renown/quintessence, Sphere powers), the resource advantages
present, shapeform/apocalypticform Traits and usechimerical. Static data, NOT a runtime check."""
import json, collections, sys
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'data/splat-pack-catalog.json'))
RES = ('bloodpool','rage','glamour','banality','nightmare','pathos','corpus','angst','faith','faithpool','torment',
       'essencepool','sekhem','arete','paradox','conviction','limitbreak','vitality','spite','yinchi','yangchi','demonchi')
def capset(x):
    a = {v['id'] for v in x['advantages']}; g = {v['group'] for v in x['advantages']}
    ft = collections.Counter(f['systype'] for f in x['features']); pw = collections.Counter(p['type'] for p in x['powers'])
    c = [flag for flag, cond in (('haswillpower','willpower' in a),('hasgnosis','gnosis' in a),('hasvirtue','virtue' in g),
         ('hasrenown','renown' in g),('hasquintessence','quintessence' in g),('hasspheres',bool(pw.get('Sphere')))) if cond]
    res = [r for r in RES if r in a]
    if res: c.append('zasoby: ' + '/'.join(res))
    if ft.get('wod.types.shapeform'): c.append('shapeform')
    if ft.get('wod.types.apocalypticform'): c.append('apocalypticform')
    if x['settings']['usechimerical']: c.append('usechimerical')
    return tuple(c)
groups = collections.OrderedDict()
for x in d['splats']:
    s = x['settings']; key = (s['game'], s['id'], s['variantsheet'], s['era'], capset(x))
    groups.setdefault(key, {'variants': set(), 'names': []}); groups[key]['variants'].add(s['variant']); groups[key]['names'].append(x['name'])
print(json.dumps({"check": "CHK-SPLAT-PROFILES", "splats": len(d['splats']), "profiles": len(groups)}))
