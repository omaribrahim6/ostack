---
name: sweep
description: Check every file for the same thing with cheap models, and get back only real hits. Use for audits, "find everywhere that X", "check all the files for X", or any question that needs every file read.
---

# Sweep

An audit is mostly reading. Cheap models read every file, a script checks that their quotes are real and that no file was skipped, and you judge only the hits.

If a search, a type or a lint rule can find it, use that. No model is cheaper than none.

1. **List** the files with a command and save the list, one path per line, relative to the repo.
2. **Say what counts**, so that two people would agree: the rule, one example of a hit, and one near miss that is fine. Read two or three files first if you need examples.
3. **Send** about 15 files (100 KB) to each cheap model, four at a time, as `../ostack/models.md` says. Save each answer straight to a file. The brief:

   > Read every line of these files in <repo path> and find each place where <the rule>. A hit: <example>. Not a hit: <near miss>. Read only, change nothing.
   > Files: <paths>
   > For each hit, say what is wrong in one plain sentence, then quote the lines that show it, copied exactly, each on its own line:
   > `> path/from/repo/root.ts:42 | the exact line of code`
   > For each file with no hits, write `clean: path/from/repo/root.ts`. Every file needs one or the other. Report only what you can show, and do not guess.

4. **Check** all the answers at once: `node ../ostack/scripts/check-quotes.mjs --repo <repo path> --files <list> <answers>` (the path is from this folder). It prints every hit with the real code around it, then the files nobody covered. Send those out again.
5. **Judge** each hit by the code printed under it. Open a file only when that is not enough. Drop what is not a real case of the rule.
6. **Stop after one pass.** If a miss would be costly, like a security audit, send every file once more in different groups and check only what is new.

Report the real hits with `file:line`, how many files were read, and what you dropped and why. Fix nothing until the user asks.
