# Compendium Gift Renown rolls in Foundry

Tested commit: `b92483aec4f733c96f37ce626f9f1be5f6c993d0`

Foundry VTT 14.371, WoD20 7.6.0. Both rolls passed on the same PC Werewolf with Wits 3, Honor permanent 4 and Honor temporary 9.

I saved each Gift in an editable world compendium, reloaded the client, reopened the item, dragged it onto the sheet and rolled the embedded copy. Glory, Honor and Wisdom appeared once in each selector. The second Gift already had Wits saved in its second field.

| Fields after F5 | Fields on the actor | Chat card | d10 results | ChatMessage ID |
|---|---|---|---|---|
| `wits + honor` | `wits + honor` | Wits (3) + Honor (4) | 6, 8, 2, 8, 7, 9, 7 | `EAQVhY8o3MqCXBQr` |
| `honor + wits` | `honor + wits` | Honor (4) + Wits (3) | 2, 8, 3, 3, 3, 6, 9 | `eWVJ5XVl9QJUR7hr` |
