<h1 align="center">
  <img src="docs/hero.webp" alt="ostack. Use your good model to think. Let cheap ones read and check. t3-pstack has 69 skills and reads about 8,200 tokens to fix and review a bug. ostack has 4 skills and reads about 1,010.">
</h1>

<p align="center">
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#the-five-skills">Skills</a> &nbsp;·&nbsp;
  <a href="#results">Results</a> &nbsp;·&nbsp;
  <a href="#choose-your-models">Models</a> &nbsp;·&nbsp;
  <a href="#when-to-use-pstack-instead">When to use pstack</a> &nbsp;·&nbsp;
  <a href="#credits">Credits</a>
</p>

ostack is a small, cheap take on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [Lauren Tan](https://github.com/poteto). pstack makes your AI work like a careful engineer: find the real cause, keep the fix small, prove it works, and have other models try to break it. The method is hers. ostack moves the repetitive reading, writing, and checking to a cheap model plus small local scripts, so it fits on a student budget. It comes from how I work on [T3 Code](https://github.com/pingdotgg/t3code).

## Install

```sh
npx skills add omaribrahim6/ostack
```

Then ask your agent to use one of the five skills:

> Use ostack to fix this bug and review my diff.

`offload` is for work your agent runs into by itself, so give it a standing yes. Add this to your `CLAUDE.md` or `AGENTS.md`:

> Before you start a chunk of easy work, put it through the test in the `offload` skill's description. If it passes, hand it off with that skill. This is my standing request to use the cheap model.

Any smaller model you already have can do the bulk work, like Haiku if you use Claude. The idea is to save your good model for the thinking and give the repetitive work to a cheaper one. I use DeepSeek V4.1 Flash. It works best in T3 Code, where one chat can hand work to another company's model.

## The five skills

Every skill pairs a cheap model with a script or command that checks its work, so you do not have to trust the cheap model on faith.

| Skill | What it does | How it stays cheap and honest |
| --- | --- | --- |
| `ostack` | Build or fix something, then try to break it before merging. | Runs `tests-fail-on-main` to prove new tests fail without the fix, sends **two** cheap reviewers in parallel (no proof, no finding), and calls your strong model once at the end only for risky changes. |
| `scout` | Answer "how does X work" questions across a codebase. | Cheap model reads the repo and returns up to 12 claims with exact line quotes; `check-quotes.mjs` verifies every quote against disk and prints the surrounding code for your main model to judge. |
| `sweep` | Audit every file for the same rule ("find everywhere that X"). | Splits the file list into ~15-file batches for parallel cheap models; `check-quotes.mjs --files` proves every quote is real and flags any file nobody read. |
| `cover` | Write tests that actually catch bugs for untested files. | One cheap model per file writes behavior tests and loops against `gaps.mjs`, a mutation script that removes blocks and flips comparisons one line at a time until the tests notice every real break. |
| `offload` | Hand off any easy bulk work your agent meets, like documenting 50 functions or translating 400 messages. | Your agent asks four things first: is it clear, checkable, big and safe? One no and it does the work itself. If all four are a yes, a cheap model does the work, a command checks it, a second cheap model corrects it, and your main model reads about ten items. |

### How `ostack` reviews a change

1. Reproduces the bug before fixing it, then makes the smallest change that works.
2. Takes the fix out and runs the new tests again with `tests-fail-on-main`. If they still pass, they are useless.
3. Sends the diff to two smaller models in parallel. Each has to run the code to prove anything it reports. No proof, no finding.
4. Fixes what holds up and sends it back, for up to three rounds.
5. Calls your strong model once, at the end, and only for risky changes like logins, payments, public APIs, and stored data.

## How much lighter

| | t3-pstack 3.1.2 | ostack |
| --- | --- | --- |
| Skills | 69 | 5 |
| Instructions read to fix a bug and review it | about 8,200 tokens | about 1,010 tokens |
| Who reviews by default | Fable 5.2, Opus 5.6 and Gemini 4 Neon | Two smaller models you already have, plus your strongest one when it is risky |

Tokens are counted at four characters each. The pstack number is `poteto-mode`, the bug fix and pull request playbooks, `interrogate` and `arena`, without the principle skills it may open along the way. The ostack number is `skills/ostack/SKILL.md` plus `skills/ostack/models.md` (`scout`, `sweep` and `cover` are about 500 to 535 tokens each, and `offload` is about 710).

The models matter more than the instructions. Fable costs [$8 in and $40 out per million tokens](https://platform.claude.com/docs/en/about-claude/pricing), and it [is not included in Claude Pro](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan), so each review on the default setup bills extra. DeepSeek V4.1 Flash is [$0.15 in and $0.60 out](https://api-docs.deepseek.com/quick_start/pricing) off-peak.

## Results

Every skill was tested on real [T3 Code](https://github.com/pingdotgg/t3code) code and graded by scripts or known ground truth on December 25, 2026, and `offload` on January 2, 2027. Skills that did not earn their place in testing were cut.

### `ostack` review (6 real T3 Code bugs)

I took six bugs I fixed in T3 Code, put them back, and ran each reviewer twice with the same brief. A bug counts as caught only if the reviewer's script fails on the broken code and passes on the merged fix. No model does the grading.

![Two cheap reviewers caught 5 of 6 bugs for $0.36. Opus 5.6 caught all 6 for $2.09.](docs/results.webp)

One DeepSeek reviewer caught 4 of 6 on the first run and 3 of 6 on the second, for $0.18 each. Because the two runs missed different bugs, sending two cheap reviewers in parallel caught **5 of 6** for **$0.36**, about a sixth of Opus 5.6's **$2.09**. Opus 5.6 caught all **6 of 6** in both runs, which is why `ostack` sends two cheap reviewers on normal changes and still calls your strong model once on risky ones.

<details>
<summary><b>Bug by bug (Dec 25, 2026, two runs each)</b></summary>

| Bug | DeepSeek #1 | DeepSeek #2 | 2× DeepSeek | Opus 5.6 (#1 / #2) |
| --- | --- | --- | --- | --- |
| [Copied error report ends in a broken character](https://github.com/pingdotgg/t3code/pull/41937) | Caught | Caught | Caught | Caught / Caught |
| [A network error is reported as "not found"](https://github.com/pingdotgg/t3code/pull/59879) | Caught | Caught | Caught | Caught / Caught |
| [Cannot snooze to 1:30 when the clocks go back](https://github.com/pingdotgg/t3code/pull/58981) | Missed | Caught | Caught | Caught / Caught |
| [Search misses words that mix accent styles](https://github.com/pingdotgg/t3code/pull/58999) | Caught | Missed | Caught | Caught / Caught |
| [Usage limit flips by a percent on refresh](https://github.com/pingdotgg/t3code/pull/42416) | Caught | Missed | Caught | Caught / Caught |
| [`env -a` hides the program being run](https://github.com/pingdotgg/t3code/pull/49135) | Missed | Missed | Missed | Caught / Caught |
| **Total** | **4 of 6** | **3 of 6** | **5 of 6** | **6 of 6 (both)** |
| **Cost at API prices** | **$0.18** | **$0.18** | **$0.36** | **$2.08 / $2.09** |
| **Median time per bug** | 4.3 min | 4.5 min | ~4.5 min (parallel) | 1.3 min |

</details>

### `scout`, `sweep`, and `cover`

| Skill | Task (on real T3 Code source) | With skill | Baseline | Tradeoff |
| --- | --- | --- | --- | --- |
| `scout` | 6 multi-file codebase questions (34 checked facts) | **34 of 34** facts, **$5.23** ($0.57 cheap + $4.66 Opus 5.6) | Opus 5.6 alone: **34 of 34** facts, **$7.35** | Same accuracy, 29% cheaper, ~4× slower |
| `sweep` | Find 12 planted comment-vs-code contradictions across 108 files | **11 of 12** (+1 real T3 Code bug), **$0.44** ($0.39 cheap workers) | Opus 5.6 alone: **12 of 12** (+1 real bug), **$3.24** | ~7× cheaper; missed 1 arguable comment (`webhookRoute.ts`) |
| `cover` | Write tests for 4 untested modules, graded against 40 real bugs | **39 of 40** bugs caught, **$0.23** ($0.20 cheap workers) | DeepSeek alone: **38 of 40** bugs caught, **$0.03** | Offloads test writing from your main model, mutation-checks every branch, and flags real bugs instead of locking them in |

### `offload` (6 jobs on real T3 Code source)

Opus 5.6 got three big easy jobs and three small ones, alone and with the skill. Nobody told it which to hand off. All 45 runs passed their scripted checks.

| Big job, average of 2 runs | Opus 5.6 alone | DeepSeek helper | Haiku 5.5 helper |
| --- | --- | --- | --- |
| Document 50 functions in 13 files | $0.86, 2 min | **$0.61**, 9 min | $0.82, 8 min |
| Wrong comments, out of 50 | 1 and 1 | 1 and 1 | 0 and 0 |
| Translate 400 messages to Spanish | $0.64, 2 min | **$0.48**, 9 min | $0.54, 7 min |
| Wrong translations, out of 400 | 0 and 0 | 8 and 10 | 6 and 6 |
| Port 15 test files off vitest | $0.76, 3 min | $0.67, 4 min | $0.78, 4 min |

- **Asking the four questions is close to free.** On a one-line fix, a rename and a sign-in change, Opus never handed the work off or opened the skill. Those runs averaged $0.09 with the skill and $0.10 without, which is noise.
- **It is cheaper, not better.** About 2 in 100 translations were wrong with a helper, and none were with Opus alone. Keep work where that matters.
- **Porting tests is not a saving.** A script can do most of it, and Opus did it mostly by itself in half of the runs. The difference is within the noise.
- **Haiku saves less than its price suggests.** It costs five times as much once a prompt passes 100,000 tokens.

Opus counted the wrong comments and translations, without knowing which setup made them. That makes it the one grade here that comes from a model, and it may favor its own writing. Costs leave out the first caching of Claude Code's own prompt, which only the first run of the hour pays.

What these numbers do not show:

- Sample sizes are small (6 bugs, 6 questions, 108-file audit, 4 modules with 40 bugs, 6 `offload` jobs). `scout`, `sweep` and `cover` are a single run, and `offload` is two runs of each big job and three of each small one. Reruns will move the numbers.
- DeepSeek is priced off-peak ($0.15 in / $0.60 out per million tokens). At peak hours it costs double.
- DeepSeek V4.1 Flash is the only cheap model tested in every skill. Haiku 5.5 was tested only in `offload`, and other small models may do better or worse.
- Cheap models are much slower than Opus 5.6 (especially when running mutation loops in `cover` or multi-batch reads in `sweep`).
- I did not test Fable or Gemini in the review eval, so I cannot say how two DeepSeek runs compare to the full pstack panel.

All outputs, scripts, and JSON logs are in [evals/results/2026-12-25](evals/results/2026-12-25) (with the earlier Dec 24 run in [evals/results/2026-12-24](evals/results/2026-12-24), and `offload` in [evals/results/2027-01-02](evals/results/2027-01-02)). To run them yourself with Node 22.18 or later:

```sh
node evals/run.mjs my-results
node evals/scout/run.mjs my-scout
node evals/sweep/run.mjs my-sweep
node evals/cover/run.mjs my-cover
node evals/offload/run.mjs my-offload
node evals/offload/judge.mjs my-offload
```

## Choose your models

ostack picks from the models you already have. To choose them yourself, create `~/.config/ostack/models.md` with two lines (either a model name or a shell command that reads a prompt on stdin). These are mine:

```text
cheap reviewer: DeepSeek V4.1 Flash, high effort, through OpenCode
final reviewer: Claude Opus 5.6, high effort
```

`cheap reviewer` is used across all five skills. Pick a cheap model that is not the model writing your code.

## When to use pstack instead

pstack does a lot that ostack does not: long unattended runs, stacked pull requests, racing several designs, performance playbooks, and 24 engineering principles. If you have a Max plan or work on a big codebase, use [pstack](https://github.com/cursor/plugins/tree/main/pstack) in Cursor or [t3-pstack](https://github.com/chhoumann/t3-pstack) in T3 Code. You can keep ostack installed next to it.

## Credits

[pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, and [t3-pstack](https://github.com/chhoumann/t3-pstack) by Christian Bager Bach Houmann, whose `interrogate` skill the review brief is adapted from. The test cases and eval targets come from [T3 Code](https://github.com/pingdotgg/t3code). All MIT, like this repo. Details in [NOTICE.md](NOTICE.md).
