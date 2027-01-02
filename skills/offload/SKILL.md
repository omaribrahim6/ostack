---
name: offload
description: Hand easy bulk work to a cheap model and keep your own usage for thinking. Use for any chunk of work, asked for or met halfway through a task, that is clear (a few lines explain it and nothing is left to decide), checkable (a command or a small sample proves it), big (far more typing than a brief and a check, and no script could do it) and safe (easy to undo, and not logins, payments, secrets, stored data or deploys). If one of the four is a no, do it yourself without opening this.
---

# Offload

The description is the test: clear, checkable, big, safe. Everything you read or type is the expensive part, so your share is one short brief, one command and one small sample. Reading all of the result costs about as much as writing it.

1. **Use a script** for the cases that follow a pattern, even if it takes some code, and hand off only what needs reading. No model is cheaper than none. For questions use `../scout/SKILL.md`, for audits `../sweep/SKILL.md`, for new tests `../cover/SKILL.md`.
2. **Look at one example**, enough to write the rule. The cheap model reads the rest.
3. **Pick the check**: the project's own test, type or lint command, or else a script of about 15 lines that fails while work is missing or something else was touched. It only has to catch unfinished work. Step 5 catches wrong work.
4. **Send** it as `../ostack/models.md` says, about 50 KB of files to each cheap model, all at once, with no file in two parts. Small parts stay cheap: Haiku 5.5 costs five times as much once a run passes 100,000 tokens. The brief:

   > In <repo path>, <the job in one sentence>. Edit only <files>.
   > The rule: <what to do each time>. Example: <before> becomes <after>.
   > If a case does not fit the rule, leave it alone and report it.
   > Run `<check>` and fix your work until it passes. Do not change the check.
   > Reply with only: the last line the check printed, and each case you left and why.

5. **Send a second cheap model** to correct each part, unless the check already proves the work is right, as tests do. The brief:

   > Someone else did this job in <repo path>: <the job and the rule>. Their work is in `<git diff command or file>`.
   > Go through every item and compare it with <the source it must match>. Assume some are wrong. Fix each wrong one in place, and leave the rest alone.
   > Run `<check>` until it passes. Reply with only: how many items you compared, and one line for each fix.

6. **Finish**: run the check, list the changed files, and read up to ten items picked at random. If they hold up, stop there and do the cases that were left. If two or more are wrong, send those back as examples once. If it is still wrong, finish it yourself.

Report what you handed off, to which model, what the check printed, and how many items you read yourself.
