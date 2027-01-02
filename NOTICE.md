# Credits

ostack is a small take on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [Lauren Tan (poteto)](https://github.com/poteto). The method is hers: reproduce before you fix, keep the change small, prove it on the real thing, and have other models try to break it, where a finding only counts if a run proves it.

Three skills start from one of hers and move the bulk of the work to a cheap model or a script:

| ostack | pstack |
| --- | --- |
| `scout` | `how` |
| `sweep` | `swarm` |
| `cover` | `tdd` and `principle-test-behavior-not-implementation` |

It also builds on:

- [t3-pstack](https://github.com/chhoumann/t3-pstack) by Christian Bager Bach Houmann, the T3 Code port. The reviewer brief in `skills/ostack/SKILL.md` and `evals/brief.md` is adapted from its `interrogate` skill, and the model lines use its format.
- [T3 Code](https://github.com/pingdotgg/t3code) by T3 Tools Inc. The code in `evals/cases/` is trimmed from it, and `evals/scout/`, `evals/sweep/`, `evals/cover/`, and `evals/offload/` test against it.

All three are MIT licensed, under the same terms as [LICENSE](LICENSE):

- pstack: Copyright (c) 2026 Lauren Tan
- t3-pstack: Copyright (c) 2026 Christian Bager Bach Houmann
- T3 Code: Copyright (c) 2026 T3 Tools Inc. ([license](evals/cases/LICENSE-t3code))
