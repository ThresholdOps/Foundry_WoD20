# Gift Renown in Foundry 14.371

WoD20 7.6.0 on `337f8f5f2cd0f3fea14a1d9b36925e12feaca6cd`. Upstream base: `2908c2b3c24d35a3b3a9e14205b0dc653751515a`.

I saved a Gift in an editable world compendium, reloaded Foundry, reopened the editor, dragged the Gift onto the PC sheet, and rolled the embedded copy. I used an existing Gift with Wits already saved in the second field for each reverse-order test. Both PCs had Wits 3 and a Renown track with 4 permanent and 9 temporary dots.

| PC | Saved keys after F5 and after the drop | Chat caption | Individual d10s | Message ID |
|---|---|---|---|---|
| Garou | wits + honor | Wits (3) + Honor (4) | 10, 7, 8, 6, 2, 9, 4 | `4vTbE5D9tOMzi8xy` |
| Garou | honor + wits | Honor (4) + Wits (3) | 5, 2, 2, 4, 9, 4, 5 | `lDPhX3NsjArwM56y` |
| Ratkin | wits + obligation | Wits (3) + Obligation (4) | 5, 2, 6, 1, 6, 4, 3 | `gIN83Qq845OFdSIy` |
| Ratkin | obligation + wits | Obligation (4) + Wits (3) | 1, 5, 2, 2, 3, 4, 7 | `2bVRvIsWoBtoE7z3` |

## Editor controls

Both fields of the unowned compendium Gift offered the same 16 track IDs: succor, harmony, humor, obedience, innovation, glory, ferocity, chie, obligation, kagayaki, toku, wisdom, valor, cunning, honor, infamy. Rank was absent.

I imported the PC Ratkin into a world Actor compendium. Both fields on its embedded Gift offered only the visible tracks on that PC: infamy, obligation, cunning. An unowned Gift in the world Items directory had no Renown group.

I emptied the catalogue in memory to simulate an unavailable pack in the form. After editing only the bonus and reloading the client, the bonus was 1 and both saved keys were intact: `wits` and `obligation`. The Node suite separately exercises a rejected pack read.

The isolated world finished with zero connected users. [Node tests and trial merge](https://github.com/ThresholdOps/wod20-qa/blob/ci-results/results/manual-50831204062.md).
