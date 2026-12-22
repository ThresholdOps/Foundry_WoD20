#!/bin/bash
set -euo pipefail
umask 077
root=/mnt/sdb/foundry-wod20
here=$(dirname "$(realpath "$0")")
repo=$(git -C "$here" rev-parse --show-toplevel)
sha=10e5a31a756e9ad267c5e1cc2d7db12fe568e302
d=$(mktemp -d)
world=wod20-831-acceptance
cleanup(){ if [[ -n ${pid:-} ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" || true; fi; rm -rf -- "$d"; }
trap cleanup EXIT
sys=$d/Data/systems/worldofdarkness
mkdir -p "$sys" "$d/Data/worlds" "$d/Config"
cp "$root/acceptance-831/data/Config/license.json" "$d/Config/"
cp -a "$root/acceptance-831/data/Data/worlds/$world" "$d/Data/worlds/"
git -C "$repo" archive "$sha" | tar -xf - -C "$sys"
(cd "$sys" && git apply "$here/blood-queue.patch")
cp "$here/audit.js" "$d/Data/worlds/$world/queue-audit.js"
python3 - "$d/Data/worlds/$world/world.json" <<'PYWORLD'
import json,sys,pathlib
p=pathlib.Path(sys.argv[1]); w=json.loads(p.read_text())
w.setdefault("scripts",[]).append("queue-audit.js")
p.write_text(json.dumps(w))
PYWORLD
python3 -c 'import json,sys;json.dump(dict(unixSocket=sys.argv[1],port=None,upnp=False,telemetry=False),sys.stdout)' "$d/server.sock" > "$d/Config/options.json"
"$root/node24/bin/node" "$root/integration-1366/app-14.371/main.js" --dataPath="$d" --world="$world" --noupnp >"$d/server.log" 2>&1 &
pid=$!
for i in {1..100}; do if curl -fsS --unix-socket "$d/server.sock" http://localhost/api/status 2>/dev/null | grep -q "$world"; then break; fi; kill -0 "$pid"; sleep 1; done
for f in system.json wod.js module/scripts/qa-blood-queue.js module/actor/data/wod-actor-base.js module/scripts/action-helpers.js module/handlebars.js; do
  curl -fsS --unix-socket "$d/server.sock" "http://localhost/systems/worldofdarkness/$f" | cmp - "$sys/$f"
done
export QA_CHROME="$root/acceptance-750-review/browser-runtime/chrome-headless-shell-linux64/chrome-headless-shell"
export QA_PASSWORD_FILE="$root/acceptance-831/gm-password"
export QA_PLAYWRIGHT="$root/dev/wod20-qa/node_modules/playwright"
"$root/node24/bin/node" "$here/measure.cjs" "$d/server.sock"
