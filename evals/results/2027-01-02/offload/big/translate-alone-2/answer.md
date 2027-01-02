I've written `locales/es.json` with all 400 strings translated into informal "tú" Spanish. A script check confirmed that the keys match `en.json` in the same order and that every `{placeholder}` is intact. I haven't seen the strings in the running app, so check longer ones for fit.

These are the wording choices to check, since they repeat across the file:

| English | Spanish | Note |
|---|---|---|
| thread | hilo | |
| settle / un-settle | concluir / reabrir | No standard Spanish equivalent, so this is my reading of the feature. |
| composer | cuadro de mensaje | |
| steer | redirigir | |
| environment | entorno | |
| pairing | emparejamiento | |
| checkpoint | punto de control | |

- **Left in English:** commit, push, pull request, diff, checkout, worktree, prompt, relay and host, as Spanish-speaking developers normally use them.
- **Regional vocabulary:** it leans towards Spain ("Añadir", "Ajustes"). If your audience is mainly Latin American, "Agregar" and "Configuración" would be more natural.
- **References to other labels:** some strings name a button or section, such as «Añadir ruta», «Configurar de otra forma» and «En curso». Those labels aren't in `en.json`, so make sure they match wherever they are translated. «Apps personalizadas» seems to refer to another product's menu, so check it against what users see there.
- **Emoji reactions:** these are reworded as "Reacciones con el emoji de risa: {names}", so they work for one name or several.
- **Search keywords:** the lowercase keyword lists are translated too, so Spanish searches should find those settings. English terms I translated there won't match in the Spanish version.
