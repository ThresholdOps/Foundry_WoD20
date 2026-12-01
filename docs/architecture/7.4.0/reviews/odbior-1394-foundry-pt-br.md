# #1394 · Printed Ability order on a Portuguese Werewolf PC

**PASS.** Foundry 14.371, WoD20 7.4.0, Brave, test world wod20-1394-acceptance, QA 1394 Player on its assigned modern Werewolf. The deployment operator verified the served PC sheet against [93f2c60](https://github.com/ThresholdOps/Foundry_WoD20/commit/93f2c60889aefa43629558c3d4728d39ab3cfdfe). The tester selected Portuguese in the player's client settings, reloaded and operated the checkbox on the rendered sheet.

| Stage | Printed order | Expressão among Talents | Rating | Three categories |
|---|---|---:|---:|---|
| Open locked sheet | Off, disabled | 4th | 3 | Alphabetical, 10 entries each |
| Unlock and enable | On | 5th | 3 | All 30 entries match the supplied Portuguese sheet by ability identity |
| Reload and reopen | On, disabled on locked sheet | 5th | 3 | Same 30 labels, Item IDs, ratings and positions |
| Unlock and disable | Off | 4th | 3 | All 30 rows identical to initial alphabetical view |
| Reload and reopen again | Off, disabled on locked sheet | 4th | 3 | All 30 rows identical to initial view |

The same embedded Expression Item was present throughout. The test read the rendered rows, including their Item IDs and rating values. The control was labelled **Usar a ordem da ficha impressa** under Configurações. The player could unlock the sheet and change the option in both directions.

### Order observed with the option enabled

| Position | Talentos | Perícias | Conhecimentos |
|---:|---|---|---|
| 1 | Prontidão | Emp. c/ Animais | Acadêmicos |
| 2 | Esportes/Atlet. | Ofícios | Computador |
| 3 | Briga | Condução | Enigmas |
| 4 | Empatia | Etiqueta | Investigação |
| 5 | Expressão | Armas de Fogo | Direito |
| 6 | Intimidação | Crime | Medicina |
| 7 | Liderança | Armas Brancas | Ocultismo |
| 8 | Inst. Primitivo | Performance | Rituais |
| 9 | Manha | Furtividade | Ciência |
| 10 | Lábia | Sobrevivência | Tecnologia |

The supplied sheet prints *Furto* for the sixth Skill. The pt-BR system translation displays *Crime* for the same Ability (Larceny). The sheet also places Intimidação before Liderança. No swap is needed for this reference. Its edition was not independently identified from the cropped image.

**Scope.** One Player, one modern Werewolf and the supplied paper sheet in Portuguese. The 233/233 Node result for the branch is a separate measurement. The test world was left in alphabetical order with the actor sheet locked. The test client language remained Portuguese.
