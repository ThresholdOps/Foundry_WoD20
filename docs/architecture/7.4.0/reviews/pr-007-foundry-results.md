# PR-007 · Custom Splat limits in Foundry 14.371

1 December 2026. **PASS for the candidate installer and persistence after reloading the client.** Two copies of the same Mortal [modern] template were given different ability and power limits. Both inputs were read back after F5. All six PCs started at 5/5 with zero Items. The table gives abilities first and powers second.

| Entry point | Template | After installation | After F5 |
| --- | --- | --- | --- |
| Stock PC sheet, scripted drop | 6/8 | 8/5 | 8/5 |
| Stock PC sheet, scripted drop | 8/6 | 6/5 | 6/5 |
| Stock OnDropItem, paired control | 6/8 | 8/5 | 8/5 |
| Stock OnDropItem, paired control | 8/6 | 6/5 | 6/5 |
| Candidate OnDropItem | 6/8 | 6/8 | 6/8 |
| Candidate OnDropItem | 8/6 | 8/6 | 8/6 |

For every row and stage, the persisted source fields and the prepared actor fields agreed. Each actor had 31 embedded Items and the Mortal sheet setting after installation. The final IDs, Item counts and limit pairs were independently compared with all six actor source snapshots after F5.

**Method.** The Foundry 14.371 GM client served the stock installer from WoD20 7.4.0 ([32e360a](https://github.com/ThresholdOps/Foundry_WoD20/commit/32e360a6953d41685bc605ba2cc68e9998b2f9b8)). Two actors went through a rendered stock PC sheet. Four additional actors went through a paired comparison using the production `OnDropItem(null, item.toDragData(), actor)` entry point, with real actors, Items, compendia and server writes. Four stock templates share the name Mortal [modern]. All inputs came from the Mortal template in the Werewolf the Apocalypse folder, with no template biography fields.

**How the candidate was loaded.** The client reconstructed the one-line production change against the served file and verified the complete Git blob against [ce25503](https://github.com/ThresholdOps/Foundry_WoD20/commit/ce25503fbadd5ccec86db38c4ecba3a77a01ee4a) before loading it. The stock and candidate blobs were `062e1b9e4cd2ea50f17ec5e6242dc7af28d49c30` and `7dd441011aea128146ecc14bbf83546b9cc41a11`. Both modules then received the same three import URL adjustments so their relative dependencies resolved to the running system. All three dependency blobs and the actor preparation file matched stock. The input setup wrote the limits only on the two Splat Items. Only the production installer wrote the actor limits. F5 discarded both in-memory modules before the final reads.

**Scope.** The candidate ran inside a real Foundry client. The server continued to serve the stock installer. Full-package deployment and a physical mouse drop on a candidate sheet were not exercised.

**Node.** On stock, the candidate regression test passed 5/5 and failed both asymmetric cases with actual writes of 8/5 and 6/5. On the candidate, the complete suite passed 209/209.

**Independent review, 1 December 2026: READY FOR UPSTREAM.** The reviewer independently checked the Git blobs and the one-line production diff, reproduced 209/209 Node passes on the candidate and the two failures on stock, and reviewed the Foundry method and results. The reviewer did not repeat the Foundry run and considered a separate deployment and mouse test unnecessary for this change.
