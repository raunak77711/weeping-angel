# Platform templates

`setup` merges these into a project's own settings. They have no effect from this folder.

- `claude-settings.json` goes into `.claude/settings.json`
- `codex-hooks.json` goes into `.codex/hooks.json` (each person reviews it once with `/hooks`)

There are deliberately **no `allow` rules**. `wa task done --run` and `wa check` execute project commands, so pre-approving `wa` would pre-approve anything. Only `ask` and `deny` are added: setup can make a project stricter, never looser.
