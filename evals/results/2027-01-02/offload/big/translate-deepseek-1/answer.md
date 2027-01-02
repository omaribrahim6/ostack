`locales/es.json` is written, with all 400 strings translated into informal "tú" Spanish. The final check printed `OK: 400 keys`: same keys in the same order, every `{placeholder}` intact, and product names still in English. I haven't committed it.

**How it was done:** I handed the translation to DeepSeek V4.1 Flash. A second DeepSeek run compared all 400 strings with the English and corrected 16. I read 28 myself: 10 picked at random, which were all fine, and 18 flagged or doubtful ones. I then reworded six, four of them so they read correctly whether `{names}` or `{providers}` holds one name or several.

**Worth a look from someone who knows the app**, because the English is ambiguous without seeing the screen:

| Key | English | Spanish now | Question |
|---|---|---|---|
| `00c6864b8b2efc98` | Add project starts in | Al agregar un proyecto, empieza en | Is this a setting for the starting folder? |
| `0b55e124bf2b5da8` | Filter {number} test | Filtrar prueba {number} | Is "test" a noun here? |
| `9dcb18a39ba4ef62` | Files in this stop | Archivos en esta parada | Is "stop" a step in the diff walkthrough? If so, "paso" is better. |
| `130b55a1410a8030` | Simlock pool (alpha) | Grupo de Simlock (alfa) | Is "Simlock pool" a feature name that should stay in English? |
| `51b1b6bc6e23c1e5` | Resolved (portable) | Resuelto (portable) | What does "portable" describe? |
| `1d6c2422201ab3f4` | Send again once its chip resolves. | Envíalo de nuevo cuando se resuelva su chip. | Is "chip" the small tag in the message box? |

**"Settle" for threads:** it's translated as "finalizar", and "un-settle" as "revertir la finalización". If you prefer another term, such as "archivar" or "cerrar", change it everywhere it appears so it stays consistent.
