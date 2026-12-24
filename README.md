<h1 align="center">
  <img src="docs/hero.webp" alt="ostack. Build with your good model. Let a cheap one try to break it. t3-pstack has 69 skills and reads about 8,200 tokens to fix and review a bug. ostack has 1 skill and reads about 830.">
</h1>

<p align="center">
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#what-it-does">What it does</a> &nbsp;·&nbsp;
  <a href="#is-the-cheap-reviewer-any-good">Results</a> &nbsp;·&nbsp;
  <a href="#when-to-use-pstack-instead">When to use pstack</a> &nbsp;·&nbsp;
  <a href="#credits">Credits</a>
</p>

ostack is a small, cheap take on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [Lauren Tan](https://github.com/poteto). pstack makes your AI work like a careful engineer: find the real cause, keep the fix small, prove it works, and have other models try to break it. The method is hers. ostack keeps the parts I use most and cuts the rest, so it fits on a student budget. It comes from how I check my own fixes to [T3 Code](https://github.com/pingdotgg/t3code).

## Install

```sh
npx skills add omaribrahim6/ostack
```

Then open a branch with changes and ask your agent:

> Use ostack to review my diff.

Any smaller model you already have can do the reviews, like Haiku if you use Claude. The idea is to save your good model for the thinking and give the repetitive checking to a smaller one. I use DeepSeek V4.1 Flash. It works best in T3 Code, where one chat can hand work to another company's model.

## What it does

1. Reproduces the bug before fixing it, then makes the smallest change that works.
2. Takes the fix out and runs the new tests again. If they still pass, they are useless.
3. Sends the change to a smaller model, which has to run the code to prove anything it reports. No proof, no finding.
4. Fixes what holds up and sends it back, for up to three rounds.
5. Calls the strong model once, at the end, and only for risky changes like logins, payments and stored data.

## How much lighter

| | t3-pstack 3.1.2 | ostack |
| --- | --- | --- |
| Skills | 69 | 1 |
| Instructions read to fix a bug and review it | about 8,200 tokens | about 830 tokens |
| Who reviews by default | Fable 5.2, Opus 5.5 and Gemini 4 Neon | A smaller model you already have, plus your strongest one when it is risky |

Tokens are counted at four characters each. The pstack number is `poteto-mode`, the bug fix and pull request playbooks, `interrogate` and `arena`, without the principle skills it may open along the way.

The reviewers matter more than the instructions. Fable costs [$8 in and $40 out per million tokens](https://platform.claude.com/docs/en/about-claude/pricing), and it [is not included in Claude Pro](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan), so each review on the default setup bills extra. A small model costs far less. The one I use, DeepSeek V4.1 Flash, is [$0.15 in and $0.60 out](https://api-docs.deepseek.com/quick_start/pricing) off-peak.

## Is the cheap reviewer any good?

I took six bugs I fixed in T3 Code, put them back, and gave both models the same brief. A bug counts as caught only if the reviewer's script fails on the broken code and passes on the fix that was merged. No model does the grading.

![DeepSeek V4.1 Flash caught 4 of 6 bugs for $0.18. Opus 5.5 caught 3 of 6 for $2.15.](docs/results.webp)

<details>
<summary><b>Bug by bug</b></summary>

| Bug | DeepSeek V4.1 Flash | Opus 5.5 |
| --- | --- | --- |
| [Copied error report ends in a broken character](https://github.com/pingdotgg/t3code/pull/41937) | Caught | Caught |
| [A network error is reported as "not found"](https://github.com/pingdotgg/t3code/pull/59879) | Caught | Caught |
| [Cannot snooze to 1:30 when the clocks go back](https://github.com/pingdotgg/t3code/pull/58981) | Caught | Caught |
| [Search misses words that mix accent styles](https://github.com/pingdotgg/t3code/pull/58999) | Caught | Missed |
| [Usage limit flips by a percent on refresh](https://github.com/pingdotgg/t3code/pull/42416) | Missed* | Missed* |
| [`env -a` hides the program being run](https://github.com/pingdotgg/t3code/pull/49135) | Missed | Missed |
| **Total** | **4 of 6** | **3 of 6** |
| **Cost at API prices** | **$0.18** | **$2.15** |
| **Median time per bug** | 4 min | 1.5 min |

\* Both spotted this one, but put it in the same script as a second problem that the merged fix does not cover, so the script fails either way.

</details>

What this does not show:

- It is six small bugs and one run each, on December 24, 2026. A rerun could change either score.
- DeepSeek is priced off-peak. At peak hours it costs double, about $0.36.
- DeepSeek is the only small model I tested. Yours may do better or worse.
- I did not test Fable or Gemini, so I can't say ostack catches as much as the full pstack panel.
- It tests the reviewers. It does not test the whole workflow against pstack's.

The scripts both models wrote are in [evals/results](evals/results/2026-12-24). To run it yourself with Node 22.18 or later, use `node evals/run.mjs my-results`.

## Choose your models

ostack picks from the models you already have. To choose them yourself, create `~/.config/ostack/models.md` with two lines. These are mine:

```text
cheap reviewer: DeepSeek V4.1 Flash, high effort, through OpenCode
final reviewer: Claude Opus 5.5, high effort
```

Pick a cheap reviewer that is not the model that writes your code.

## When to use pstack instead

pstack does a lot that ostack does not: long unattended runs, stacked pull requests, racing several designs, performance work, and 24 engineering principles. If you have a Max plan or work on a big codebase, use [pstack](https://github.com/cursor/plugins/tree/main/pstack) in Cursor or [t3-pstack](https://github.com/chhoumann/t3-pstack) in T3 Code. You can keep ostack installed next to it.

## Credits

[pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, and [t3-pstack](https://github.com/chhoumann/t3-pstack) by Christian Bager Bach Houmann, whose `interrogate` skill the review brief is adapted from. The test cases come from [T3 Code](https://github.com/pingdotgg/t3code). All MIT, like this repo. Details in [NOTICE.md](NOTICE.md).
