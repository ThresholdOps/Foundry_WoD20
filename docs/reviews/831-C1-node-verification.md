# Gift Renown verification

Integration base: `8260db3522c8cdb65e06275c779f5203ae0f28f4`. Contract: [unified acceptance](https://github.com/ThresholdOps/Foundry_WoD20/blob/48936a1047a0cd6850ecdd8ba52904a9c9f8eb80/docs/reviews/831-C1-unified-acceptance.md).

| Node 22.23.2 check | Dependency | Candidate |
|---|---:|---:|
| Full npm test, files passed | 34/34 | 35/35 |
| Named tests, each file run in its own process | 479/479 | 505/505 |
| Gift checks alone, including baseline controls | 6/26 | 26/26 |
| Separate HTML integration checks | 0/2 | 2/2 |

The Gift suite follows the sheet action into the power dialog and counts d10 results attached to each ChatMessage. At permanent Honor 4, temporary 9, both actor models produced 4/4/7/7 dice for Honor alone in each slot and for each ordering with Wits 3. On legacy Gurahl the same fixture produced 2 for tagged Honor and 6 for unprefixed honor, labeled Succor. The dependency controls include both selector lists in both attribute editions, the existing secondary Ability write, Rite and Other Trait. Ordinary rolls were observed through Actor and Item write spies.

The HTML checks compile the production templates, use the installed V14 select helper and exercise the WoD20 Item submit handler. Document persistence and ChatMessage creation use test doubles. To repeat the HTML checks, install `handlebars@4.7.8` and `jsdom@26.1.0` in a temporary directory, then run from the repository root:

```sh
NODE_PATH=/path/to/temp/node_modules \
FOUNDRY_CLIENT=/path/to/foundry/public/scripts/foundry.mjs \
node --experimental-test-isolation=none --test tests/integration/gift-renown-html.mjs
```

C1-12 covers real world and compendium transfers, F5, GM and Player Owner sessions, G9 message IDs and server-side write acknowledgements. These require the subsequent Foundry acceptance run.

## Mutation results

Each mutation was applied separately to a disposable candidate copy. The unmodified Gift suite passed immediately before and after the mutations. All 17 changes triggered a failing assertion.

| ID | Isolated change | Failing assertion in test |
|---|---|---|
| M01 | skip dice2 options | contract: an ownerless Gift offers each portable track once in both lists |
| M02 | skip dice2 dialog read | contract: legacy positional honor on Ratkin reads and labels Obligation |
| M03 | skip dice2 confirmation read | contract: a missing explicit track does not send a partial chat card |
| M04 | ownerless Garou only | contract: an ownerless Gift offers each portable track once in both lists |
| M05 | read PC temporary | dependency: all sixteen PC IDs resolve independently without mutating their Items |
| M06 | read legacy temporary | contract: four Honor pools on both actor models |
| M07 | use stale roll at zero | only exact canonical tags on qualifying PC documents can roll |
| M08 | ignore explicit useroll | current bare keys retain explicit roll, custom Advantage, Rank and same-ID Ability |
| M09 | read wrong legacy slot | contract: a compendium Honor Gift reads Gurahl's first slot, not its Succor |
| M10 | use physical slot label | contract: a compendium Honor Gift reads Gurahl's first slot, not its Succor |
| M11 | take first generic Advantage | only exact canonical tags on qualifying PC documents can roll |
| M12 | take same-ID Ability for tag | contract: explicit category retains configured useroll even beside a same-ID Ability |
| M13 | admit Power on PC | only exact canonical tags on qualifying PC documents can roll |
| M14 | extend reads to Rite | Rite, Other Trait and other power families keep the dependency's roll behavior |
| M15 | drop unavailable saved option | both menus preserve a saved unavailable tag and out-of-menu Attribute |
| M16 | permit partial roll | contract: a missing explicit track does not send a partial chat card |
| M17 | extra Item write on ordinary roll | current bare keys retain explicit roll, custom Advantage, Rank and same-ID Ability |
