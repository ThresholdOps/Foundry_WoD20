# Review of the Combination Discipline contract

**REWORK on AC-2 and its test T-A1.** The proposed fix for PC Path is supported by both reports. One observable selector decision is missing. As written, a form offering only Path and Virtues in addition to the current options could pass every selector check.

[Contract reviewed](https://github.com/ThresholdOps/Foundry_WoD20/blob/52e95726ae0878b50a73b2ce98b397d2211e94c9/docs/reviews/831-A-implementation-contract.md) | [Selector and roll report](./raport.md) | [Mechanics report](./analiza-mechaniki.md) | [Earlier cross-review](./recenzja-831-a.md)

## Requested amendment

**AC-2.** For a rollable Combination, the ordered dice2 options (value, label and group, including the empty option) match ordinary Discipline Power on the same actor and with the same attribute edition. This includes the nine Attributes of that edition, Path and the existing Virtue entries. Apply this to a PC, a legacy actor and an unowned Item.

**T-A1.** Compare those complete dice2 arrays in 20th and 5th. In dice1 keep the AC-1 checks, including both labels for each shared key. An owned PC can already supply some keys through its Advantages. The unowned Item is the decisive control for static availability.

On the base, an unowned Combination offers 51 dice2 entries and an ordinary Discipline offers 66 in either edition. The difference is nine Attributes, Path and five Virtue entries (three distinct Virtue keys). Appearance and Perception distinguish the 20th list, Composure and Resolve the 5th list. A saved Combination using Road 6 first and Wits 3 second already rolls 9d10 on both actor models. Currently an author cannot select Wits there. Extending the existing condition gives the author that choice and preserves the existing roll calculation. An explicit decision to offer only Path and Virtues would instead require separating the two parts of the block. [Selector](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/scripts/select/power-roll.js#L242) | [Attribute contribution](https://github.com/JohanFalt/Foundry_WoD20/blob/fc15340ee24fddd1102cb1d3bc05df201f0b801c/module/dialogs/dialog-power.js#L724)

## Acceptance criteria

These are judgments about the contract. The measurements characterize the unmodified release.

| Criterion | Assessment and evidence |
|---|---|
| AC-1 | Agree. The world/compendium Item lacks Path and the Virtues in dice1. On a PC the dynamic entries can mask this. Keep the two labels for each shared key and the empty second slot for a Conscience-only roll. |
| AC-2 | Amend as above. The additional Attributes can already be rolled in dice2 on both actor models. |
| AC-3 | Agree. Compare ordered value/label/group entries to the recorded baseline for each listed family, including Other Trait and the one-entry dice2 list for Charm. |
| AC-4 | Agree. In the independent fixture, Wits 3 + named Road 6 gives 3 dice and no Road label on PC for both families. Road by itself in dice2 gives 0. The expected results are 9 and 6. The contract's 3 + 7 fixture should give 10. PC accepts a literal name in the embedded Advantage's system.label as well as a localization key. |
| AC-5 | Agree. Legacy gives 9 and 6 respectively in that same fixture and displays its custom Road name. Its flat Path record has a separate custom field. |
| AC-6 | Agree. Road alone in dice1 gives 6 on both models with Road 6; Road 7 should give 7. The literal PC name and the legacy label=custom fixture exercise the respective editor formats. |
| AC-7 | Agree. Conscience 4 gives 4 alone in either slot on either model. Manipulation 2 + Instinct 3 gives 5. Conscience/Conviction share a stored selector key, as do Self-Control/Instinct; retaining the actor's current label requires no alias redesign. |
| AC-8 | Agree. A missing Path contributes zero, the other component keeps its value, and the dialog must open without an exception. Also distinguish an existing Path rated zero from a missing Path. The new behavior still needs a candidate test. |
| AC-9 | Agree. Confirm in Foundry with a writable world pack, a saved pair of keys, and the same source dropped onto a PC and a legacy Vampire. Reopen after F5 and count actual dice and read the Road label. The earlier template render established that both controls exist, without exercising Foundry persistence. |
| AC-10 | Agree. The baseline report records 448 passing cases. The attached upstream TAP summarizes 33 passing test files. The candidate must pass the full suite including new tests. |

## Regression tests

| Test | Review |
|---|---|
| T-A1 | Amend as above. Testing only presence of the four stored keys would miss the nine missing Attributes in dice2. |
| T-A2 | Suitable. Use the existing matrix as the baseline, preserving order, duplicate values with distinct labels, and edition. Compare entries, not just sets of keys. |
| T-A3 | Suitable for the pool. For the chat requirement in AC-4, assert the rendered message title contains the owner's Road name and value as well as counting the dice. An assertion on abilityName alone ends before the chat card. A named Road alone in dice2 is a useful companion fixture. |
| T-A4 | Suitable. Include a standalone Conscience, a standalone Road, both slot orders and an absent Path. Because the Path reader is shared, also characterize an existing generic Power with stored dice2=path. The same read correction applies there without adding selector options to generic Power. |
| T-A5 | Suitable. Record the served revision, raw keys on reopen, localized label and dice count after F5 on each actor model. Browser acceptance awaits a candidate. |

## Boundaries and provenance

The [mechanics report](./analiza-mechaniki.md) identifies *Firm Stance* in *W20: Changing Ways*, p. 153. It uses Honor as the pool. *Trick Shot* adds permanent Glory to an existing pool. The supplement resolves the open source question in section 3 of the contract; neither Gift changes the scope of this stage. Virtue alias redesign, Hunter Virtues, trait modifiers and the separate PC sheet row display may be reviewed independently.

The source of the first report is the broad selector and roll probe. The mechanics report adds six roll observations. The later cross-review supplies independent single-slot fixtures, literal Road names and actor-specific labels. The initial caution about exposing Path in dice2 is superseded because this contract also fixes its reader. This review used those saved records and inspected the pinned source; it used no new Foundry or Node roll measurements.
