I've written `locales/es.json` with all 400 strings in Spanish, using informal "tú". A script confirmed that the keys and their order match `en.json` and that every placeholder is intact. Three values are the same as in English because they're only placeholders, symbols and "tokens". I translated from the strings alone, without seeing them in the app.

**Terms I chose**

| English | Spanish |
|---|---|
| thread | hilo |
| settle / un-settle | concluir / reabrir |
| composer | editor de mensajes |
| steer | redirigir |
| pairing / link (machines, threads) | emparejamiento / vincular |
| snooze | posponer |

- **Developer terms:** I kept commit, push, pull request (masculine, "el pull request"), diff, checkout, worktree, prompt and relay in English. "Merge" is "fusionar".
- **Regional Spanish:** the wording is mostly neutral but leans towards Spain in places, such as "añadir" and "Intro".

**Worth checking**
- **Search keywords:** a few values are hidden search terms, such as `3328b44c964ef58d` and `60669bf712200346`. I translated them but kept some English words, like "clone" and "merge", so both languages find results.
- **Labels from other apps:** macOS paths use Apple's Spanish names, such as "Privacidad y seguridad → Acceso total al disco". I also translated "Custom apps" and "Add" in `928f963f58d98b21`; if that app's menus only appear in English, change those back.
- **Ambiguous strings:** I had to guess the meaning of a few short ones:
  - `9549a160004549ab`: "Pick" is "Seleccionar".
  - `a5169b903d6a9126`: "working section" is "sección En curso".
  - `1d6c2422201ab3f4`: "chip" is "etiqueta".
