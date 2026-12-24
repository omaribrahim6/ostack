---
name: ostack
description: Build or fix something, then have a cheap model try to break it before it merges. Use for "ostack this", "review my diff", "is this ready to merge", or before opening a pull request.
---

# ostack

You write the code. A smaller model does the repetitive part, trying to break it round after round. A strong model looks once, at the end, and only when the change is risky.

## Build

1. Say the goal in one sentence, and the check that will prove it.
2. **Bug:** reproduce it first. Rule causes out by running things until one is left. **Feature:** settle the shape of the data before the logic.
3. Make the smallest change that meets the goal. Fix the cause, not the symptom. Do not touch anything else.
4. Run the check on the real thing. "It compiles" is not a check.
5. For a bug fix, prove the new tests catch it: `bash <this folder>/scripts/tests-fail-on-main -- <test command>`. Exit 0 means they fail without the fix, which is what you want. Exit 1 means they prove nothing, so rewrite them. Exit 2 is a setup problem.

Write the code yourself. Start another agent only to review.

## Review

| Risk | What changed | Who reviews |
| --- | --- | --- |
| Green | Docs, tests, a new file nothing uses yet | Nobody. Your check is enough |
| Yellow | Code that runs | The cheap reviewer |
| Red | Login, payments, stored data, a public API, secrets, deploys, anything you cannot undo | The cheap reviewer, then the final reviewer, then the user approves |

When unsure, go one up.

Commit first, so the reviewer works on the real change. Send it this brief and nothing else from the chat:

> Goal: <one sentence>. Review `git diff <base>...<commit>` in <repo path>.
> Break this change. Prove each finding by running the real code. Reply with only: the command, what it printed, what it should print. Leave out style and anything you did not run. Do not edit the change. No findings is a valid result. End with SATISFIED or CHANGES.

For each finding, rerun the command yourself. Drop it if it does not reproduce, or if no real user could cause it. Fix the rest and turn each repro into a test. Then send the same reviewer only the new commit and one line for each finding you dropped. Stop at SATISFIED or after three rounds, and show the user anything still open.

The final reviewer gets the same brief once, on the finished diff. Send fixes from that pass back to the cheap reviewer.

## Models

Use the `cheap reviewer:` and `final reviewer:` lines in `~/.config/ostack/models.md` if it exists. If not, pick from what the user has and say so:

- **Cheap reviewer:** a smaller model than the one that wrote the code, ideally from another company.
- **Final reviewer:** their strongest model. Ask first if it bills extra.

In T3 Code, use `delegate_task` with `role: "review"` and `isolation: "worktree"`, and `t3_thread_send` for later rounds. Elsewhere, use a subagent on another model (`model: "haiku"` in Claude Code) or another agent's command (`opencode run`). Give it its own git worktree, and keep its session for later rounds.

If a reviewer cannot run, say so. Never count your own review in its place.

## Report

Five lines at most: what changed, the check and its output, the test proof, findings fixed and dropped, and anything that did not run. Say what was checked, not that it is bug free.
