# Roll trait evidence on WoD20 7.6.0

| Document or artifact | Contents |
|---|---|
| [Technical report](./raport.md) | Full selector and roll analysis across PC, legacy and unowned Items. |
| [Mechanics report](./analiza-mechaniki.md) | Full tabletop analysis, seven proposed criteria and nine example regressions. |
| [Cross-review](./recenzja-831-a.md) | Reconciles the two original recommendations using single-slot rolls. |
| [Contract review](./contract-review.md) | Decisions on AC-1 through AC-10 and T-A1 through T-A5. |
| [Matrix](./matrix.json) and [diagnostic TAP](./probe.tap) | 128 contexts, 256 distinct lists, 1,738 rolls, seven passing characterization tests. |
| [Extended probe](./mechanics-probe.mjs) and [extra observations](./mechanics-extra-rolls.json) | Eighth test for Firm Stance, Brand and Eye. The original report records 8/8; only its six additional rows are stored separately. Its first 1,738 rows and all selector lists match the matrix. |
| [Single-slot and alias observations](./recenzja-831-a-pomiary.json) and [TAP](./recenzja-831-a.tap) | 44 chat rolls, five passing characterization tests. |
| [Upstream suite output](./upstream-suite.tap) | Node's file-level summary of the base suite. |

All results describe upstream [fc15340](https://github.com/JohanFalt/Foundry_WoD20/tree/fc15340ee24fddd1102cb1d3bc05df201f0b801c). Passing characterization tests include reproduction of known wrong roll counts.

## Reproducing the archived Node probes

Use Node 22.23.2. The following commands preserve the original scripts' relative import layout and write new observations in a temporary directory. Start in the directory containing this README in a clone with the base commit available. Install the two probe dependencies in the temporary directory or provide the matching installed modules there.

```bash
evidence=$PWD
repo=$(git rev-parse --show-toplevel)
scratch=$(mktemp -d)
mkdir -p "$scratch/dev" "$scratch/integration-1366/app-14.371" "$scratch/probes"
git clone --quiet --local "$repo" "$scratch/dev/upstream-main"
git -C "$scratch/dev/upstream-main" checkout --quiet --detach fc15340ee24fddd1102cb1d3bc05df201f0b801c
npm install --prefix "$scratch/app" classic-level@3.0.0 handlebars@4.7.10
ln -s "$scratch/app/node_modules" "$scratch/integration-1366/app-14.371/node_modules"
cp "$evidence/"*.mjs "$evidence/run.sh" "$scratch/probes/"
cd "$scratch/probes"
bash run.sh
cmp matrix.json "$evidence/matrix.json"
node --experimental-test-isolation=none --test recenzja-831-a.test.mjs
cmp recenzja-831-a-pomiary.json "$evidence/recenzja-831-a-pomiary.json"
node --experimental-test-isolation=none --test mechanics-probe.mjs
```

The last probe writes its extended matrix into the same scratch directory. Node uses Foundry stand-ins for rendering and rolling. The Foundry UI, compendium save/drop sequence and F5 on the candidate are pending acceptance steps.
