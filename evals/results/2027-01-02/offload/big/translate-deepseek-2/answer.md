I've written `locales/es.json` with all 400 strings in natural Spanish, using "tú". My check script passed: the keys and their order match, every `{placeholder}` is unchanged, the product names it looks for are still in English, and it found no formal "usted" wording from its list. I haven't committed the file.

**Who did what:** DeepSeek V4.1 Flash (high effort) translated everything. A second run of it compared all 400 strings with the English and fixed 8. I read 10 random strings plus the ones the two runs reported, not the whole file. I also restored two token counters, such as `{used} / {budget} tokens`, which are identical in both languages.

**Terms I chose, used throughout:**

| English | Spanish |
|---|---|
| thread | hilo |
| composer | editor de mensajes |
| environment | entorno |
| settle / un-settle | finalizar / reabrir |
| steer | redirigir |
| pairing | emparejamiento |

Pull request, commit, push, diff, worktree, checkout, host and relay stay in English. If you already use another word for "settle" in Spanish, tell me, as it's the term with the least obvious translation.

**Worth checking on screen**, because the English alone didn't settle the meaning:
- **"Add project starts in":** now "Al añadir un proyecto, empieza en", which assumes a folder path follows it.
- **"Filter {number} test":** now "Filtrar prueba {number}".
- **"Resolved (portable)":** now "Resuelto (portable)", which is masculine and may not match what it describes.
- **"{label}: Limited. {message}":** now "{label}: limitado. {message}", also masculine whatever the label is.
