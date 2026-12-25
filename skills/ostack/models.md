# Models

`~/.config/ostack/models.md` decides if it exists. It has one line per role. A value is a model, or a command that reads a prompt on stdin:

```text
cheap reviewer: opencode run -m opencode-go/deepseek-v4.1-flash#high
final reviewer: Claude Opus 5.6, high effort
```

`cheap reviewer` is the cheap model in every ostack skill. If the file is missing, pick from what the user has and say so:

- **Cheap reviewer:** a smaller model than the one running this chat, ideally from another company.
- **Final reviewer:** their strongest model. Ask first if it bills extra.

## Starting the cheap model

- **T3 Code:** `delegate_task`, and `t3_thread_send` for later rounds.
- **A command:** write the brief to a file, then run `<command> < brief.md > report.md` in the background. Start several at once when they do not share files. Its answer goes in the file, so read only the part you need.
- **Anything else:** a subagent on that model, such as `model: "haiku"` in Claude Code.

It sees only the brief, so give it full paths. If it writes files while anyone else does, give it its own git worktree. If it cannot run, say so, and never count your own work in its place.
