#!/usr/bin/env python3
"""CHK-SPLAT-REF v2: integrity of Splat -> component UUID references in system packs.
Input: directory of JSON dumps produced by dump-packs.mjs. Output: JSON summary on stdout.
A reference counts as resolved only if the whole UUID has the form
Compendium.<namespace>.<pack>.Item.<id> (exactly 5 segments), the namespace is this
system (worldofdarkness), the pack exists in the dump and holds an Item with that _id.
Static data check of the repository packs; NOT a Foundry runtime check
(it does not prove Foundry resolves the UUID, e.g. pack visibility or permissions)."""
import json, glob, os, sys, collections
NAMESPACE = "worldofdarkness"
CONFIG_SPLAT = {"vampire","werewolf","mage","changeling","hunter","demon","wraith","mummy","exalted","mortal","creature","changingbreed","spirit"}
d = sys.argv[1]
src = {}
for f in glob.glob(os.path.join(d, '*.json')):
    p = os.path.basename(f)[:-5]
    for r in json.load(open(f)):
        if r['key'].startswith('!items!'):
            src[(p, r['_id'])] = r
splats = [r for r in json.load(open(os.path.join(d, 'splats.json'))) if r['key'].startswith('!items!')]
ok = 0; unique_ok = set(); missing = []; malformed = []; renamed = set(); outside_config = collections.Counter()
for r in splats:
    sid = r['system']['settings'].get('id')
    if sid not in CONFIG_SPLAT: outside_config[sid] += 1
    for k in ('abilities', 'advantages', 'features', 'powers'):
        for a in r['system'].get(k, []):
            uuid = a.get('uuid', '')
            p = uuid.split('.')
            if len(p) != 5 or p[0] != 'Compendium' or p[1] != NAMESPACE or p[3] != 'Item' or not p[4]:
                malformed.append([r['name'], k, a.get('name'), uuid]); continue
            key = (p[2], p[4])
            if key not in src:
                missing.append([r['name'], k, a.get('name'), uuid]); continue
            ok += 1; unique_ok.add(uuid)
            if src[key]['name'] != a.get('name'): renamed.add((a.get('name'), src[key]['name']))
print(json.dumps({"check": "CHK-SPLAT-REF", "version": 2, "splats": len(splats),
                  "references_ok": ok, "unique_uuids_ok": len(unique_ok),
                  "references_malformed": malformed, "references_missing": missing,
                  "embedded_name_differs_from_source": sorted(renamed),
                  "settings_id_outside_CONFIG_splat": outside_config}, indent=1))
