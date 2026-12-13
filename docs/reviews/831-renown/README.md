# Direct Renown in Gift pools and the existing PC Other Trait roll

**Recommendation.** Let a Werewolf Gift read the owner's permanent Renown when a track is explicitly selected. File the existing PC Other Trait problem separately: a player can already choose Honor in its editor, then roll zero dice with Honor 4. The Gift needs new selector options and support for two actor models; the Other Trait needs a correction to an existing, reachable roll.

**Baseline.** Upstream main was [fc15340, WoD20 7.6.0](https://github.com/JohanFalt/Foundry_WoD20/tree/fc15340ee24fddd1102cb1d3bc05df201f0b801c). This evidence branch starts at that commit. Both [Hunter Virtues](https://github.com/JohanFalt/Foundry_WoD20/pull/1541) and [Combination traits](https://github.com/JohanFalt/Foundry_WoD20/pull/1542) were open at measurement time.

## What supplies the number?

| Source | Permanent and temporary | Roll value used by the stock system |
|---|---|---|
| PC Werewolf | Three embedded Advantage Items, each with a stable system.id (glory, honor, wisdom), group renown and its own system.permanent and system.temporary. | system.roll is a separate stored number. The standalone pack and the embedded definitions in the modern Werewolf Splat all start at 0/0, roll 0. Both tracks are enabled, temporary may exceed permanent, and useroll is false. Changing the dots leaves roll at its previous value. |
| Legacy Werewolf | actor.system.renown[id].permanent and .temporary. Each track also has a label and max. The legacy sheet writes the corresponding actor field. | These tracks have no roll field. The power dialog checks legacy Advantages, Abilities and Virtues. It never consults actor.system.renown. |
| PC Other Trait | The Item stores a selector key. For dice1 the dialog finds the owner's live Advantage by that key. | The dialog reads the embedded system.roll even when useroll is false. The edit list admits visible Advantages. Directly invoking rollAdvantage on stock Honor still declines the roll, by design. |

The probe reads working copies of both LevelDB packs. The modern Splat is iZIbuVK2k919yBL8. The Advantage document IDs are Y0QfmyajgbeP4HQr (Glory), ryrpH7yFKE6am52c (Honor) and jZzlzhx5uEz100fp (Wisdom). The PC sheet derives a convenience map from the Items; the synthetic control below distinguishes a read from the live Item from a read from this map. [PC sheet](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/template/pc-actor-sheet.js#L1302) | [PC dot edit](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/action-helpers.js#L980) | [Advantage calculation](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/items/data/wod-item-base.js#L296) | [Legacy data](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/template.json#L934) | [Legacy dot edit](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/template/werewolf-actor-sheet.js#L222)

## Observed pools on the release

Wits 3, Honor 4 permanent / 9 temporary, Glory 2/8, Wisdom 3/7, difficulty 6, neutral modifiers. Each row counts evaluated 1d10 rolls and compares them with the rolls on the single resulting chat message. An empty slot contributes zero. The last column is a proposed acceptance target, not a result on patched code.

| Item and saved dice1 / dice2 | PC dice | Legacy dice | Target |
|---|---:|---:|---:|
| Gift: Honor / empty | 0 | 0 | 4 |
| Gift: empty / Honor | 0 | 0 | 4 |
| Gift: Wits / Honor | 3 | 3 | 7 |
| Gift: Honor / Wits | 3 | 3 | 7 |
| Gift: Glory alone in either slot; paired with Wits in either order | 0; 3 | 0; 3 | 2; 5 if configured as a direct component |
| Gift: Wisdom alone in either slot; paired with Wits in either order | 0; 3 | 0; 3 | 3; 6 if configured as a direct component |
| Other Trait: Honor / empty | 0 | outside the legacy selector | 4 on PC |
| Other Trait: Glory or Wisdom / empty | 0 each | outside the legacy selector | 2 or 3 on PC |

**Authoring versus rolling.** The stock Gift selectors offer none of the three Renown keys in either slot, on PC, legacy or an unowned Item. The Gift measurements use explicitly stored keys. Wits is available in dice1, and a stored Wits works in dice2 even though the Gift editor does not offer it there. The PC Other Trait first-slot reproduction uses a legal editor choice. Its second slot does not offer Renown and its PC read path there looks up Abilities. [Selectors](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/select/power-roll.js#L94) | [Gift dispatch and reads](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L346) | [Other Trait read](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-trait.js#L132)

**Counterchecks.** With Honor 4/9, changing only the live PC roll to 6 while the map still contains 0 gives 9 dice with Wits in either order and 6 on Other Trait. With useroll=true and usebothrolls=true, the normal Advantage calculation yields 13 and both rolls use 13. A custom Advantage in the same group with a different ID retains its stored 5. On the stock track, changing permanent 4 -> 0 -> 4 and temporary 9 -> 1 still gives 3 dice with Wits. These are fixture controls, not changes to shipped documents.

## Smallest implementation worth testing

1. **Read at roll time.** Use one small, read-only lookup for a direct Werewolf Renown component. Use the existing keys. Limit the PC case to a Werewolf PC, a resolved Advantage in group renown and the three explicit IDs. For the shipped useroll=false tracks, take permanent, including a real zero. For useroll=true, keep the existing effective roll and settings. For legacy Werewolf, take renown[key].permanent. Preserve the actor's current label, including the legacy tribe-dependent display name. Return "unhandled" for absent/custom/unrelated records; leave the caller's existing fallback and trait precedence intact. Do not copy values into roll, synchronize the actor map, or call update during preparation or a roll. [PC lookup](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/actor/api-handler.js#L572) | [Legacy display](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/handlebars.js#L287)
2. **Gift only.** Use the lookup in both Gift slots on their existing read paths. Honor is the smallest rules-backed addition to both static Gift menus, including a world or compendium Item without an owner. Glory and Wisdom use the same storage and can be supported as explicit component choices for custom Gifts if that authoring scope is accepted. Do not infer either from a Gift's text. Keep general menus, useroll and unrelated roll dialogs unchanged. Keep Honor / Wits as a saved-pair regression; exposing Attributes in Gift dice2 would be a separate selector decision. *Firm Stance* is a concrete Honor-only roll. The secondary source attributes it to *Changing Ways*. The cited transcription says to roll Honor; using permanent dots is the design assumption to confirm at acceptance. [Firm Stance](https://www.wyrmfoe.com/2650/firm-stance/) | [Prior tabletop analysis and limits](https://github.com/ThresholdOps/Foundry_WoD20/blob/76337e7ebba49706daa8b5a68dc8ed3d25bcabe8/docs/reviews/831-evidence/analiza-mechaniki.md)
3. **Separate Other Trait issue.** For its already selectable PC dice1, apply the same narrow reading rule after the existing Advantage lookup. Retain the old behavior for nonstandard IDs, other groups and opt-in roll settings. This fixes saved Other Traits without editing the Item or broadening its selectors. It can ship independently of the Gift authoring change. The earlier Renown issue concerns missing sheet resources; the Hunter issue concerns different Items. [Renown display issue](https://github.com/JohanFalt/Foundry_WoD20/issues/1469) | [Hunter Virtues issue](https://github.com/JohanFalt/Foundry_WoD20/issues/1540)

## Verification and independent reproduction

[Diagnostic tests](./renown.test.mjs) | [Recorded TAP and per-roll counts](./results.tap). **9/9 tests, 36 chat messages** on Node 22.23.2. The tests use production selector functions, the sheet's RollDialog action, production DialogPower or DialogRoll, and DiceRoller. Foundry objects, rendering, chat and die faces are test doubles. The actor is a fixture; the PC track definitions come from the shipped Splat and the legacy tracks from template.json. Each output row lists actor, Item family, dice1, dice2, first contribution, second contribution and chat dice. A green diagnostic reproduces the release behavior, including the defect.

From the evidence checkout with Node 22, run the command below. The package is installed in a temporary directory, outside the project. The probe copies both packs before opening them.

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" classic-level@3.0.0
CLASSIC_LEVEL="$deps/node_modules/classic-level" node --experimental-test-isolation=none --test --test-reporter=tap docs/reviews/831-renown/renown.test.mjs
```

**Foundry 14.371 follow-up.** On stock 7.6.0, use an owned, rollable Other Trait with dice1=Honor, empty dice2, bonus 0 and a PC Werewolf at Honor 4. Reopen after F5 and count chat dice. Repeat with a candidate expecting 4, then 0, then 4 as the permanent rating changes; vary temporary independently. Compare source fields and record Item/Actor write attempts around just the roll. For a Gift, test the four Honor rows on both actors, an ownerless definition and a second owner with a different rating. Keep controls for a same-ID Ability conflict, a different Advantage in group renown, an explicitly roll-enabled Advantage and a missing track. A player-facing Foundry run and write-traffic measurement remain pending. This branch contains no system or pack change.
