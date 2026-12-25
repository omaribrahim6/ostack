---
name: cover
description: Get tests that really catch bugs, written by a cheap model and checked by a script that breaks the code on purpose. Use for "write tests for this", "add coverage", "are these tests any good", or before a refactor of untested code.
---

# Cover

Writing tests is a lot of typing, so a cheap model does it. Passing tests prove little, so `scripts/gaps.mjs` in this folder breaks the code one line at a time and lists every break the tests miss. You write none of the tests yourself.

1. **Pick** the files, and the fastest command that runs the tests of one file. Do not read the files. If the user only asks whether the tests are good, run `node <this folder>/scripts/gaps.mjs --test "<command>" <file>`, report the gaps, and stop.
2. **Send** one cheap model per file, all at once, as `../ostack/models.md` says. The brief:

   > Write tests for <file> in <repo path>, in <test file>, in the style of the tests already there. Edit only that test file. What the code is for: <one sentence>.
   > Work out the right answer for each case from what the code is for, its names and its comments, not by copying what it returns. If the code looks wrong, leave that case out and report it.
   > Test through what the file exports, with real values: normal use, each limit and one step past it, empty and missing input, and each kind of bad input.
   > When they pass, run `node <this folder>/scripts/gaps.mjs --test "<command for this test file>" <file>`. It lists breaks your tests did not notice. Add a case for each one and run it again, until what is left cannot change any result.
   > Reply with only: the last line it printed, each gap you left and why, and each place where the code looks wrong, with the input, what it returns and what it should return.

3. **Check** that all the tests pass together and that only test files changed.
4. **Judge** what they reported. Run each "looks wrong" input yourself. A real bug goes to the user, and is not fixed or locked in by a test unless they ask. Send a gap back if the reason for it does not hold.

Report the files covered, the gaps left, and any bugs found.
