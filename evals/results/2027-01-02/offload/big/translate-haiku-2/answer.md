I've written `locales/es.json` with all 400 strings translated into Spanish, in the same key order as `en.json`. My check passes (`OK 400 keys`). It covers keys, order, placeholders, final punctuation and "usted". The file isn't committed.

**Who did what**
- **Translation:** Claude Haiku 5.5, your cheap reviewer, translated the whole file. A second Haiku run compared every string with the English and fixed 8.
- **My review:** I read 10 random strings, all good, plus about 20 picked because they were ambiguous or related. I haven't read the other 370 or so myself.
- **My fixes:** I changed 6 of the ones I picked. One was a real mistranslation: "host browser automation" had been read as "the host's browser". The others were toggles and options worded as commands, and unclear labels.

**Worth checking in the app**

The English doesn't say enough to be sure of these:

| Key | English | Spanish |
|---|---|---|
| `0b55e124bf2b5da8` | Filter {number} test | Condición del filtro {number} (I assumed "test" means the filter's condition) |
| `9dcb18a39ba4ef62` | Files in this stop | Archivos en esta parada (assumes a stop on the guided diff tour) |
| `00c6864b8b2efc98` | Add project starts in | «Añadir proyecto» empieza en (assumes a starting folder follows) |

**Wording choices**
- **Settle:** "settle" for a thread is "dar por terminado", and "un-settle" is "reactivar".
- **Kept in English:** "pull request", "commit", "diff", "worktree" and "checkout" stay in English, as Spanish-speaking developers normally use them.
