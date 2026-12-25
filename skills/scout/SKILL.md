---
name: scout
description: Have a cheap model read the codebase and answer with quotes that a script checks against the code. Use for "how does X work", "where is X handled", "what happens when X", or before changing code you have not read.
---

# Scout

Finding the code is most of the cost of a question and takes the least judgment. A cheap model finds it, a script checks its quotes, and you do the thinking.

If you can already name the one or two files that hold the answer, open them and skip this.

1. Start the cheap model as `../ostack/models.md` says. Send one scout per question, all at once, and save each answer straight to a file. The brief:

   > Question: <the question, with every part it must cover>. The code is in <repo path>. Read only, change nothing.
   > Follow the code from where it starts to where it ends, across files. Look for the cases that change the answer: limits, defaults, other callers, and settings that turn it off. Stop once every part is answered.
   > Reply with at most 12 claims, one plain sentence each. Under each claim, quote the one or two lines that prove it, copied exactly, each on its own line:
   > `> path/from/repo/root.ts:42 | the exact line of code`
   > End with **Not found**: the parts you could not prove. Do not guess.

2. Run `node ../ostack/scripts/check-quotes.mjs --repo <repo path> <report>` (the path is from this folder). It prints the whole report with the real code around each quote, and marks quotes that are not in the code. Read this output, not the report file. Drop any claim that rests on a bad quote.
3. Judge each claim by the code printed under it, since a true quote can sit under a wrong claim. Do not search the repo again. Open a file only for something the printed code leaves open and the answer turns on.
4. If part of the question has no quote behind it, send that part to a new scout once. After that, look yourself.

Answer the question first, then the `file:line` for each fact. Say what nobody proved.
